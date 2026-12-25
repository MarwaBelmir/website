import { Router } from 'express'
import { requireUser } from '../auth.js'
import { one, query } from '../db.js'
import { fail, number, text } from '../http.js'

const router = Router()
router.use(requireUser)

const toMessage = (m) => ({
  id: m.id, propertyId: m.property_id, propertyTitle: m.property_title, senderId: m.sender_id,
  receiverId: m.receiver_id, content: m.content, createdAt: m.created_at, isRead: !!m.is_read,
})

// One conversation per person, newest first.
router.get('/', async (req, res) => {
  const me = req.user.id
  const rows = await query(`SELECT m.*, c.other_id, c.unread, u.name AS other_name, u.role AS other_role, u.is_verified AS other_verified
    FROM (SELECT IF(sender_id = ?, receiver_id, sender_id) AS other_id, MAX(id) AS last_id,
            SUM(receiver_id = ? AND is_read = 0) AS unread
          FROM messages WHERE sender_id = ? OR receiver_id = ? GROUP BY other_id) c
    JOIN messages m ON m.id = c.last_id JOIN users u ON u.id = c.other_id ORDER BY m.id DESC`, [me, me, me, me])
  res.json({ items: rows.map((r) => ({
    user: { id: r.other_id, name: r.other_name, role: r.other_role, isVerified: !!r.other_verified },
    unread: Number(r.unread), last: toMessage(r),
  })) })
})

router.get('/unread', async (req, res) => {
  res.json(await one('SELECT COUNT(*) AS count FROM messages WHERE receiver_id = ? AND is_read = 0', [req.user.id]))
})

router.get('/with/:id', async (req, res) => {
  const me = req.user.id, other = number(req.params.id, 'id', { min: 1, int: true })
  const user = await one('SELECT id, name, role, is_verified FROM users WHERE id = ?', [other])
  if (!user) fail(404, 'user_not_found')
  await query('UPDATE messages SET is_read = 1 WHERE receiver_id = ? AND sender_id = ? AND is_read = 0', [me, other])
  const rows = await query(`SELECT * FROM messages WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
    ORDER BY id DESC LIMIT 200`, [me, other, other, me])
  res.json({ user: { id: user.id, name: user.name, role: user.role, isVerified: !!user.is_verified }, items: rows.reverse().map(toMessage) })
})

router.post('/', async (req, res) => {
  const b = req.body ?? {}
  const content = text(b.content, 'content', { min: 1, max: 4000 })
  const receiver = await one('SELECT id, name FROM users WHERE id = ?', [number(b.receiverId, 'receiverId', { min: 1, int: true })])
  if (!receiver) fail(404, 'user_not_found')
  if (receiver.id === req.user.id) fail(409, 'own_property')
  const property = b.propertyId ? await one('SELECT id, title FROM properties WHERE id = ?', [String(b.propertyId)]) : null
  const { insertId } = await query('INSERT INTO messages SET ?', [{
    property_id: property?.id ?? null, property_title: property?.title ?? null, sender_id: req.user.id, sender_name: req.user.name,
    receiver_id: receiver.id, receiver_name: receiver.name, content,
  }])
  res.status(201).json({ message: toMessage(await one('SELECT * FROM messages WHERE id = ?', [insertId])) })
})

export default router
