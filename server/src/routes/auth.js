import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { checkPassword, endSession, hashPassword, publicUser, requireUser, startSession } from '../auth.js'
import { one, query } from '../db.js'
import { choice, fail, phoneNumber, text } from '../http.js'

const router = Router()
const limiter = rateLimit({
  windowMs: 15 * 60_000, limit: 30, standardHeaders: true, legacyHeaders: false, skipSuccessfulRequests: true,
  handler: (_q, res) => res.status(429).json({ error: 'too_many_requests' }),
})

const email = (v) => {
  const s = text(v, 'email', { min: 1, max: 190 }).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) fail(422, 'invalid_field', 'email')
  return s
}
const newPassword = (v) => {
  if (typeof v !== 'string' || v.length < 8) fail(422, 'weak_password', 'password')
  // bcrypt only reads the first 72 bytes
  if (Buffer.byteLength(v) > 72) fail(422, 'invalid_field', 'password')
  return v
}

router.post('/register', limiter, async (req, res) => {
  const b = req.body ?? {}
  const values = [
    email(b.email), newPassword(b.password), text(b.name, 'name', { min: 2, max: 150 }),
    choice(b.role, 'role', ['tenant', 'owner']), phoneNumber(b.phone, 'phone', true),
  ]
  values[1] = await hashPassword(values[1])
  let id
  try {
    id = (await query('INSERT INTO users (email, password, name, role, phone) VALUES (?)', [values])).insertId
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') fail(409, 'email_taken', 'email')
    throw err
  }
  const user = await one('SELECT * FROM users WHERE id = ?', [id])
  startSession(res, user)
  res.status(201).json({ user: publicUser(user) })
})

router.post('/login', limiter, async (req, res) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  const user = await one('SELECT * FROM users WHERE email = ?', [email(req.body?.email)])
  if (!(await checkPassword(user, password))) fail(401, 'bad_credentials')
  startSession(res, user)
  res.json({ user: publicUser(user) })
})

router.post('/logout', (_req, res) => { endSession(res); res.status(204).end() })
router.get('/me', (req, res) => res.json({ user: publicUser(req.user) }))

router.patch('/me', requireUser, limiter, async (req, res) => {
  const b = req.body ?? {}
  const name = text(b.name, 'name', { min: 2, max: 150 })
  const phone = phoneNumber(b.phone, 'phone')
  if (b.newPassword) {
    if (!(await checkPassword(req.user, String(b.currentPassword ?? '')))) fail(403, 'wrong_password', 'currentPassword')
    await query('UPDATE users SET password = ? WHERE id = ?', [await hashPassword(newPassword(b.newPassword)), req.user.id])
  }
  await query('UPDATE users SET name = ?, phone = ? WHERE id = ?', [name, phone, req.user.id])
  res.json({ user: publicUser(await one('SELECT * FROM users WHERE id = ?', [req.user.id])) })
})

export default router
