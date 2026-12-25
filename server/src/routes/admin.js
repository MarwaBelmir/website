import { Router } from 'express'
import { publicUser, requireRole } from '../auth.js'
import { one, query } from '../db.js'
import { fail } from '../http.js'
import { findProperties } from '../properties.js'

const router = Router()
router.use(requireRole('admin'))

router.get('/overview', async (req, res) => {
  const [stats, users, properties] = await Promise.all([
    one(`SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM properties) AS properties,
      (SELECT COUNT(*) FROM bookings) AS bookings, (SELECT COUNT(*) FROM bookings WHERE status = 'pending') AS pending,
      (SELECT COUNT(*) FROM messages) AS messages, (SELECT AVG(price) FROM properties WHERE price > 0) AS averagePrice`),
    query(`SELECT u.*, (SELECT COUNT(*) FROM properties p WHERE p.owner_id = u.id) AS listings FROM users u ORDER BY u.id DESC`),
    findProperties({}, { userId: req.user.id, limit: 1000 }),
  ])
  res.json({ stats, users: users.map((u) => ({ ...publicUser(u), listings: u.listings })), properties: properties.items })
})

router.put('/users/:id/verified', async (req, res) => {
  const { affectedRows } = await query('UPDATE users SET is_verified = ? WHERE id = ?', [req.body?.verified === true, req.params.id])
  if (!affectedRows) fail(404, 'user_not_found')
  res.json({ user: publicUser(await one('SELECT * FROM users WHERE id = ?', [req.params.id])) })
})

router.delete('/users/:id', async (req, res) => {
  const user = await one('SELECT * FROM users WHERE id = ?', [req.params.id])
  if (!user) fail(404, 'user_not_found')
  if (user.role === 'admin') fail(403, 'cannot_delete_admin')
  await query('DELETE FROM users WHERE id = ?', [user.id]) // listings, bookings and messages follow by foreign key
  res.status(204).end()
})

export default router
