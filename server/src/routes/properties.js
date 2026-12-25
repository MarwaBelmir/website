import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { requireRole, requireUser } from '../auth.js'
import { one, query } from '../db.js'
import { choice, fail, number, phoneNumber, text } from '../http.js'
import { CONDITIONS, DAIRAS, SELECT, TYPES, findProperties, priceStats, toProperty } from '../properties.js'

const router = Router()
const PAGE = 12
const PROMOTION_DAYS = 30

const load = async (id, userId = 0) => {
  const row = await one(`${SELECT} WHERE p.id = ?`, [userId, id])
  if (!row) fail(404, 'property_not_found')
  return row
}
async function loadOwn(req) {
  const row = await load(req.params.id, req.user.id)
  if (row.owner_id !== req.user.id && req.user.role !== 'admin') fail(403, 'forbidden')
  return row
}

const httpUrl = (v, field) => {
  const s = text(v, field, { max: 500 })
  if (!s) return null
  if (!/^https?:$/.test(URL.canParse(s) ? new URL(s).protocol : '')) fail(422, 'invalid_field', field)
  return s
}

function parseBody(b = {}) {
  const images = b.images ?? []
  if (!Array.isArray(images) || images.length > 6) fail(422, 'too_many_images', 'images')
  return {
    title: text(b.title, 'title', { min: 1 }),
    daira: choice(b.daira, 'daira', DAIRAS),
    neighborhood: text(b.neighborhood, 'neighborhood', { min: 1, max: 150 }),
    location_url: httpUrl(b.locationUrl, 'locationUrl'),
    price: number(b.price, 'price'),
    area: number(b.area, 'area', { max: 1e7 }),
    bedrooms: number(b.bedrooms, 'bedrooms', { max: 50, int: true }),
    bathrooms: number(b.bathrooms, 'bathrooms', { max: 50, int: true }),
    type: choice(b.type, 'type', TYPES),
    condition: choice(b.condition, 'condition', CONDITIONS),
    furnished: b.furnished === true ? 'نعم' : 'لا',
    description: text(b.description, 'description', { max: 5000 }) || null,
    phone: phoneNumber(b.phone, 'phone', true),
    images: JSON.stringify(images.map((i) =>
      typeof i === 'string' && /^\/uploads\/[\w-]+\.(jpg|png|webp)$/.test(i) ? i : httpUrl(i, 'images')).filter(Boolean)),
  }
}

router.get('/', async (req, res) => {
  const { sort, page, ownerId, ...filters } = req.query
  const p = Math.min(1000, Math.max(1, Math.trunc(Number(page)) || 1))
  const result = await findProperties(filters, { userId: req.user?.id, sort, limit: PAGE, offset: (p - 1) * PAGE })
  res.json({ ...result, page: p, pages: Math.max(1, Math.ceil(result.total / PAGE)) })
})

router.get('/summary', async (_req, res) => {
  const [types, dairas] = await Promise.all([
    query('SELECT type AS name, COUNT(*) AS count FROM properties GROUP BY type ORDER BY count DESC'),
    query('SELECT daira AS name, COUNT(*) AS count FROM properties GROUP BY daira ORDER BY count DESC'),
  ])
  res.json({ types, dairas })
})

router.get('/mine', requireRole('owner', 'admin'), async (req, res) => {
  res.json(await findProperties({ ownerId: req.user.id }, { userId: req.user.id, limit: 500 }))
})

router.get('/favorites', requireUser, async (req, res) => {
  const rows = await query(`${SELECT} WHERE f.user_id IS NOT NULL ORDER BY f.created_at DESC`, [req.user.id])
  res.json({ items: rows.map(toProperty), total: rows.length })
})

router.get('/:id', async (req, res) => {
  const row = await load(req.params.id, req.user?.id)
  if (req.user?.id !== row.owner_id) {
    await query('UPDATE properties SET views_count = views_count + 1 WHERE id = ?', [row.id])
    row.views_count++
  }
  // Compare with other priced listings of the same type.
  const stats = await priceStats({ type: row.type }, row.id)
  let verdict = 'insufficient'
  if (!row.price) verdict = 'onCall'
  else if (stats.count >= 2) verdict = row.price < stats.avg * 0.9 ? 'low' : row.price > stats.avg * 1.1 ? 'high' : 'fair'
  res.json({ property: toProperty(row), analysis: { verdict, average: stats.avg, count: stats.count, min: stats.min, max: stats.max } })
})

router.post('/', requireRole('owner', 'admin'), async (req, res) => {
  const id = `web_${randomUUID()}`
  await query('INSERT INTO properties SET ?', [{ id, owner_id: req.user.id, ...parseBody(req.body) }])
  res.status(201).json({ property: toProperty(await load(id, req.user.id)) })
})

router.put('/:id', requireRole('owner', 'admin'), async (req, res) => {
  const { id } = await loadOwn(req)
  await query('UPDATE properties SET ? WHERE id = ?', [parseBody(req.body), id])
  res.json({ property: toProperty(await load(id, req.user.id)) })
})

router.delete('/:id', requireRole('owner', 'admin'), async (req, res) => {
  const { id } = await loadOwn(req)
  await query('DELETE FROM properties WHERE id = ?', [id])
  res.status(204).end()
})

router.put('/:id/promotion', requireRole('owner', 'admin'), async (req, res) => {
  const { id } = await loadOwn(req)
  const on = req.body?.active === true
  await query('UPDATE properties SET is_promoted = ?, promoted_until = IF(?, UTC_TIMESTAMP() + INTERVAL ? DAY, NULL) WHERE id = ?', [on, on, PROMOTION_DAYS, id])
  res.json({ property: toProperty(await load(id, req.user.id)) })
})

router.put('/:id/favorite', requireUser, async (req, res) => {
  const { id } = await load(req.params.id)
  await query('INSERT IGNORE INTO favorites (user_id, property_id) VALUES (?, ?)', [req.user.id, id])
  res.json({ isFavorite: true })
})
router.delete('/:id/favorite', requireUser, async (req, res) => {
  await query('DELETE FROM favorites WHERE user_id = ? AND property_id = ?', [req.user.id, req.params.id])
  res.json({ isFavorite: false })
})

export default router
