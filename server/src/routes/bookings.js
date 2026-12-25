import { Router } from 'express'
import { requireRole, requireUser } from '../auth.js'
import { one, query } from '../db.js'
import { choice, fail, number, text } from '../http.js'

const router = Router()
router.use(requireUser)

const SELECT = `SELECT b.*, p.neighborhood, p.daira, p.type, t.phone AS tenant_phone, o.name AS owner_name, p.phone AS property_phone
  FROM bookings b JOIN properties p ON p.id = b.property_id JOIN users t ON t.id = b.tenant_id LEFT JOIN users o ON o.id = b.owner_id`

export const toBooking = (b) => ({
  id: b.id, propertyId: b.property_id, propertyTitle: b.property_title, neighborhood: b.neighborhood, daira: b.daira, type: b.type,
  tenant: { id: b.tenant_id, name: b.tenant_name, phone: b.tenant_phone },
  owner: { id: b.owner_id, name: b.owner_name, phone: b.property_phone },
  startDate: b.start_date.toISOString().slice(0, 10), months: b.months, totalPrice: b.total_price,
  notes: b.notes, status: b.status, createdAt: b.created_at,
})
const list = async (condition, params) =>
  ({ items: (await query(`${SELECT} WHERE ${condition} ORDER BY b.created_at DESC, b.id DESC`, params)).map(toBooking) })

router.get('/', async (req, res) => res.json(await list('b.tenant_id = ?', [req.user.id])))
router.get('/incoming', requireRole('owner', 'admin'), async (req, res) => res.json(await list('b.owner_id = ?', [req.user.id])))
router.get('/all', requireRole('admin'), async (_req, res) => res.json(await list('1 = 1', [])))

router.post('/', async (req, res) => {
  const b = req.body ?? {}
  const property = await one('SELECT * FROM properties WHERE id = ?', [text(b.propertyId, 'propertyId', { min: 1, max: 64 })])
  if (!property) fail(404, 'property_not_found')
  if (property.owner_id === req.user.id) fail(409, 'own_property')

  const start = text(b.startDate, 'startDate', { min: 10, max: 10 })
  const date = new Date(`${start}T00:00:00Z`)
  // toISOString also rejects dates such as 2026-02-31
  if (!/^\d{4}-\d\d-\d\d$/.test(start) || isNaN(date) || date.toISOString().slice(0, 10) !== start) fail(422, 'invalid_field', 'startDate')
  if (date.getTime() < Date.now() - 36 * 3600_000) fail(422, 'past_date', 'startDate')
  const months = number(b.months, 'months', { min: 1, max: 60, int: true })

  if (await one("SELECT id FROM bookings WHERE property_id = ? AND tenant_id = ? AND status = 'pending'", [property.id, req.user.id])) fail(409, 'already_requested')
  const { insertId } = await query('INSERT INTO bookings SET ?', [{
    property_id: property.id, property_title: property.title, tenant_id: req.user.id, tenant_name: req.user.name,
    owner_id: property.owner_id, start_date: `${start} 00:00:00`, months, total_price: property.price * months,
    notes: text(b.notes, 'notes', { max: 2000 }) || null,
  }])
  res.status(201).json({ booking: toBooking(await one(`${SELECT} WHERE b.id = ?`, [insertId])) })
})

router.patch('/:id', async (req, res) => {
  const status = choice(req.body?.status, 'status', ['approved', 'rejected', 'cancelled'])
  const booking = await one('SELECT * FROM bookings WHERE id = ?', [req.params.id])
  if (!booking) fail(404, 'booking_not_found')
  const allowed = status === 'cancelled'
    ? booking.tenant_id === req.user.id
    : booking.owner_id === req.user.id || req.user.role === 'admin'
  if (!allowed) fail(403, 'forbidden')
  // Checked inside the UPDATE, so two answers sent at once cannot both succeed.
  const from = status === 'cancelled' ? ['pending', 'approved'] : ['pending']
  const { affectedRows } = await query('UPDATE bookings SET status = ? WHERE id = ? AND status IN (?)', [status, booking.id, from])
  if (!affectedRows) fail(409, 'booking_closed')
  res.json({ booking: toBooking(await one(`${SELECT} WHERE b.id = ?`, [booking.id])) })
})

export default router
