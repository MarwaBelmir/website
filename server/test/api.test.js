// Runs against a throwaway database on the configured MySQL server.
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after, before } from 'node:test'

const DB = `ijar_test_${process.pid}_${Date.now()}`
process.env.DB_NAME = DB
process.env.RENTAL_API_URL = ''
process.env.DASHSCOPE_API_KEY = ''
process.env.UPLOADS_DIR = await mkdtemp(join(tmpdir(), 'ijar-uploads-'))
const { migrate } = await import('../src/migrate.js')
const { app } = await import('../src/app.js')
const { pool, one, query } = await import('../src/db.js')

let server, base
before(async () => {
  await migrate(() => {})
  await migrate(() => {}) // a second run changes nothing
  server = app.listen(0)
  await new Promise((r) => server.once('listening', r))
  base = `http://127.0.0.1:${server.address().port}/api`
})
after(async () => {
  server?.close(); server?.closeAllConnections()
  await query(`DROP DATABASE IF EXISTS \`${DB}\``)
  await pool.end()
  await rm(process.env.UPLOADS_DIR, { recursive: true, force: true })
})

const call = async (cookie, method, path, body) => {
  const form = body instanceof FormData
  const r = await fetch(base + path, { method, headers: { ...(cookie && { cookie }), ...(body && !form && { 'content-type': 'application/json' }) }, body: form ? body : body && JSON.stringify(body) })
  return { status: r.status, body: r.status === 204 ? null : await r.json(), cookie: r.headers.getSetCookie()[0]?.split(';')[0], raw: r.headers.getSetCookie()[0] }
}
const login = async (role) => (await call(null, 'POST', '/auth/login', { email: `${role}@ijarplus.dz`, password: `${role}123` })).cookie
const register = async (role, email) => call(null, 'POST', '/auth/register', { role, email, name: 'Test Person', phone: '0660 00 00 09', password: 'long-enough' })
const listing = { title: 'شقة تجريبية', type: 'شقة', daira: 'بشار', neighborhood: 'حي البدر', price: '٢٥٠٠٠', area: 80, bedrooms: 3, bathrooms: 1, condition: 'جيدة', furnished: true, phone: '0660 00 00 09', images: [] }
const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10)

test('all three seeded accounts sign in and get a bcrypt hash', async () => {
  for (const role of ['admin', 'owner', 'tenant']) {
    const cookie = await login(role)
    assert.ok(cookie, role)
    const me = await call(cookie, 'GET', '/auth/me')
    assert.equal(me.body.user.role, role); assert.equal(me.body.user.password, undefined)
    assert.match((await one('SELECT password FROM users WHERE email = ?', [`${role}@ijarplus.dz`])).password, /^\$2/)
    assert.ok(await login(role), 'signs in again after the upgrade')
  }
  assert.equal((await call(null, 'POST', '/auth/login', { email: 'owner@ijarplus.dz', password: 'nope' })).status, 401)
})

test('sign-up validates, sets a safe cookie and cannot create an admin', async () => {
  const ok = await register('tenant', 'New@Example.com')
  assert.equal(ok.status, 201); assert.match(ok.raw, /HttpOnly/); assert.match(ok.raw, /SameSite=Lax/)
  assert.equal((await register('tenant', 'new@example.com')).body.error, 'email_taken')
  assert.equal((await register('admin', 'x@example.com')).status, 422)
  assert.equal((await call('ijar_session=forged', 'GET', '/auth/me')).body.user, null)
})

test('search: seed count, filters, order, special characters', async () => {
  const get = async (q) => (await call(null, 'GET', `/properties?${new URLSearchParams(q)}`)).body
  const all = await get({})
  assert.equal(all.total, 19); assert.equal(all.pages, 2); assert.ok(all.items[0].isPromoted)
  assert.equal((await get({ page: 2 })).items.length, 7)
  const cheap = await get({ maxPrice: 25000 })
  assert.ok(cheap.total > 0 && cheap.items.every((p) => p.price > 0 && p.price <= 25000))
  assert.ok((await get({ type: 'شقة', rooms: 3 })).items.every((p) => p.type === 'شقة' && p.bedrooms === 3))
  assert.equal((await get({ daira: 'تاغيت' })).total, 1)
  assert.equal((await get({ q: "%' OR 1=1 --" })).total, 0)
  assert.equal((await get({ sort: 'constructor' })).total, 19)
  const asc = (await get({ sort: 'priceAsc' })).items.map((p) => p.price)
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b))
})

test('listings: only owners post, only the owner or admin changes', async () => {
  const [owner, tenant, admin] = await Promise.all(['owner', 'tenant', 'admin'].map(login))
  const other = (await register('owner', 'other@example.com')).cookie
  assert.equal((await call(null, 'POST', '/properties', listing)).status, 401)
  assert.equal((await call(tenant, 'POST', '/properties', listing)).status, 403)
  const made = await call(owner, 'POST', '/properties', { ...listing, owner_id: 1, is_promoted: 1 })
  assert.equal(made.status, 201)
  const p = made.body.property
  assert.equal(p.price, 25000); assert.equal(p.owner.id, 2); assert.equal(p.isPromoted, false)
  for (const bad of [{ price: -1 }, { type: 'x' }, { locationUrl: 'javascript:alert(1)' }, { images: ['javascript:x'] }, { images: Array(7).fill('https://a.dz/a.jpg') }, { title: ' ' }]) {
    assert.equal((await call(owner, 'POST', '/properties', { ...listing, ...bad })).status, 422, JSON.stringify(bad))
  }
  for (const [method, path, body] of [['PUT', '', listing], ['PUT', '/promotion', { active: true }], ['DELETE', '']]) {
    assert.equal((await call(other, method, `/properties/${p.id}${path}`, body)).status, 403)
  }
  assert.equal((await call(owner, 'PUT', `/properties/${p.id}/promotion`, { active: true })).body.property.isPromoted, true)
  await query('UPDATE properties SET promoted_until = UTC_TIMESTAMP() - INTERVAL 1 DAY WHERE id = ?', [p.id])
  assert.equal((await call(null, 'GET', `/properties/${p.id}`)).body.property.isPromoted, false, 'promotion runs out')
  assert.equal((await call(admin, 'DELETE', `/properties/${p.id}`)).status, 204)
  assert.equal((await call(null, 'GET', `/properties/${p.id}`)).status, 404)
})

test('favourites belong to one account', async () => {
  const [owner, tenant] = await Promise.all(['owner', 'tenant'].map(login))
  await call(tenant, 'PUT', '/properties/ds_01/favorite'); await call(tenant, 'PUT', '/properties/ds_01/favorite')
  assert.deepEqual((await call(tenant, 'GET', '/properties/favorites')).body.items.map((p) => p.id), ['ds_01'])
  assert.equal((await call(owner, 'GET', '/properties/favorites')).body.total, 0)
  await call(tenant, 'DELETE', '/properties/ds_01/favorite')
  assert.equal((await call(tenant, 'GET', '/properties/favorites')).body.total, 0)
})

test('bookings: price from the server, right people answer, once', async () => {
  const [owner, tenant] = await Promise.all(['owner', 'tenant'].map(login))
  const stranger = (await register('tenant', 'stranger@example.com')).cookie
  const ask = (cookie, extra) => call(cookie, 'POST', '/bookings', { propertyId: 'ds_03', startDate: tomorrow, months: 3, total_price: 1, ...extra })
  assert.equal((await ask(owner)).body.error, 'own_property')
  assert.equal((await ask(tenant, { startDate: '2020-01-01' })).body.error, 'past_date')
  assert.equal((await ask(tenant, { startDate: '2099-02-31' })).status, 422)
  assert.equal((await ask(tenant, { months: 0 })).status, 422)
  const { booking } = (await ask(tenant)).body
  assert.equal(booking.totalPrice, 84000); assert.equal(booking.startDate, tomorrow)
  assert.equal((await ask(tenant)).body.error, 'already_requested')
  const answer = (cookie, status) => call(cookie, 'PATCH', `/bookings/${booking.id}`, { status })
  assert.equal((await answer(tenant, 'approved')).status, 403); assert.equal((await answer(stranger, 'cancelled')).status, 403)
  assert.equal((await call(stranger, 'GET', '/bookings')).body.items.length, 0)
  assert.equal((await call(owner, 'GET', '/bookings/incoming')).body.items[0].id, booking.id)
  assert.equal((await answer(owner, 'approved')).body.booking.status, 'approved')
  assert.equal((await answer(owner, 'rejected')).body.error, 'booking_closed')
  assert.equal((await answer(tenant, 'cancelled')).body.booking.status, 'cancelled')
})

test('messages reach the other person only, and become read', async () => {
  const [owner, tenant] = await Promise.all(['owner', 'tenant'].map(login))
  const third = (await register('tenant', 'third@example.com')).cookie
  assert.equal((await call(tenant, 'POST', '/messages', { receiverId: 2, content: 'هل العقار متاح؟', propertyId: 'ds_03' })).status, 201)
  assert.equal((await call(tenant, 'POST', '/messages', { receiverId: 2, content: '  ' })).status, 422)
  assert.equal((await call(owner, 'GET', '/messages/unread')).body.count, 1)
  const [c] = (await call(owner, 'GET', '/messages')).body.items
  assert.equal(c.user.id, 3); assert.equal(c.unread, 1)
  assert.equal((await call(owner, 'GET', '/messages/with/3')).body.items[0].content, 'هل العقار متاح؟')
  assert.equal((await call(owner, 'GET', '/messages/unread')).body.count, 0)
  assert.equal((await call(third, 'GET', '/messages/with/2')).body.items.length, 0)
})

test('uploads accept real images only', async () => {
  const owner = await login('owner')
  const send = (cookie, bytes, name) => { const f = new FormData(); f.append('images', new Blob([bytes], { type: 'image/png' }), name); return call(cookie, 'POST', '/uploads', f) }
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)])
  const ok = await send(owner, png, '../../evil.html')
  assert.equal(ok.status, 201); assert.match(ok.body.urls[0], /^\/uploads\/[\w-]+\.png$/)
  assert.equal((await send(owner, Buffer.from('<script>alert(1)</script>'), 'a.png')).body.error, 'bad_image')
  assert.equal((await send(owner, Buffer.alloc(6 * 1024 * 1024), 'a.png')).body.error, 'image_too_big')
  assert.equal((await send(await login('tenant'), png, 'a.png')).status, 403)
})

test('assistant, estimate and description work without outside services', async () => {
  const owner = await login('owner')
  const chat = async (message) => (await call(null, 'POST', '/ai/chat', { message })).body
  assert.equal((await chat('شقة F3 في بشار')).kind, 'match')
  const close = await chat('فيلا مفروشة في بشار')
  assert.equal(close.kind, 'close'); assert.equal(close.items[0].type, 'فيلا')
  assert.equal((await chat('تحليل الأسعار')).stats.count, 16)
  assert.equal((await chat('مستودع')).kind, 'none')
  const facts = { type: 'شقة', daira: 'بشار', neighborhood: 'حي البدر', area: 80, bedrooms: 3, condition: 'جيدة', furnished: false }
  const e = (await call(owner, 'POST', '/ai/predict', facts)).body
  assert.equal(e.source, 'local'); assert.ok(e.low <= e.price && e.price <= e.high)
  assert.match((await call(owner, 'POST', '/ai/describe', facts)).body.description, /حي البدر/)
})

test('estimate uses the prediction service only for what it knows, and survives it failing', async () => {
  const { config } = await import('../src/config.js')
  const { createServer } = await import('node:http')
  const seen = []
  let status = 200
  const stub = createServer((req, res) => {
    let data = ''
    req.on('data', (c) => { data += c }).on('end', () => { seen.push([req.url, JSON.parse(data)]); res.writeHead(status, { 'content-type': 'application/json' }).end('{"price":28300,"low":22700,"high":33900}') })
  }).listen(0)
  await new Promise((r) => stub.once('listening', r))
  config.rentalApi = `http://127.0.0.1:${stub.address().port}`
  try {
    const facts = { type: 'شقة', daira: 'بشار', neighborhood: 'وسط المدينة', area: '٩٠', bedrooms: 3, condition: 'جيدة', furnished: false }
    const ask = async (extra) => (await call(null, 'POST', '/ai/predict', { ...facts, ...extra })).body
    assert.deepEqual(await ask(), { source: 'model', price: 28300, low: 22700, high: 33900 })
    assert.deepEqual(seen, [['/predict', { type: 'شقة', district: 'وسط المدينة', area: 90, rooms: 3, condition: 'جيدة', furnished: 'لا' }]])
    assert.equal((await ask({ type: 'فيلا' })).source, 'local'); assert.equal((await ask({ daira: 'تاغيت', neighborhood: 'وسط تاغيت' })).source, 'local')
    assert.equal(seen.length, 1, 'unknown types and places are not sent')
    status = 500
    assert.equal((await ask()).source, 'local')
  } finally { config.rentalApi = ''; stub.close(); stub.closeAllConnections() }
})

test('admin area is closed to others; deleting a user removes their listings and session', async () => {
  const [owner, admin] = await Promise.all(['owner', 'admin'].map(login))
  for (const path of ['/admin/overview', '/bookings/all']) assert.equal((await call(owner, 'GET', path)).status, 403)
  const u = await register('owner', 'gone@example.com')
  await call(u.cookie, 'POST', '/properties', listing)
  assert.equal((await call(admin, 'PUT', `/admin/users/${u.body.user.id}/verified`, { verified: true })).body.user.isVerified, true)
  assert.equal((await call(admin, 'DELETE', '/admin/users/1')).status, 403)
  assert.equal((await call(admin, 'DELETE', `/admin/users/${u.body.user.id}`)).status, 204)
  assert.equal((await call(u.cookie, 'GET', '/auth/me')).body.user, null)
  assert.equal((await one('SELECT COUNT(*) AS n FROM properties WHERE owner_id = ?', [u.body.user.id])).n, 0)
})
