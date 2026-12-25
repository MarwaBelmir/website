import { createHash, timingSafeEqual } from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { config } from './config.js'
import { one, query } from './db.js'
import { fail } from './http.js'

const COOKIE = 'ijar_session'
const WEEK = 7 * 24 * 3600
const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: config.cookieSecure, path: '/' }

export const hashPassword = (p) => bcrypt.hash(p, 11)
const dummyHash = await hashPassword('no such account')

// Accounts exported from the app use plain SHA-256. They work, and are upgraded to bcrypt at sign-in.
export async function checkPassword(user, password) {
  if (!user) { await bcrypt.compare(password, dummyHash); return false }
  if (!/^[0-9a-f]{64}$/.test(user.password)) return bcrypt.compare(password, user.password)
  const ok = timingSafeEqual(createHash('sha256').update(password).digest(), Buffer.from(user.password, 'hex'))
  if (ok) await query('UPDATE users SET password = ? WHERE id = ?', [await hashPassword(password), user.id])
  return ok
}

export function startSession(res, user) {
  const token = jwt.sign({ sub: String(user.id) }, config.jwtSecret, { expiresIn: WEEK })
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: WEEK * 1000 })
}
export const endSession = (res) => res.clearCookie(COOKIE, cookieOptions)

export const publicUser = (u) => u && {
  id: u.id, email: u.email, name: u.name, role: u.role, phone: u.phone,
  isVerified: !!u.is_verified, createdAt: u.created_at,
}

// The user is read on every request, so a deleted account loses access at once.
export async function loadUser(req, _res, next) {
  req.user = null
  const token = req.cookies?.[COOKIE]
  if (token) {
    let id
    try { id = Number(jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }).sub) } catch { /* expired or forged */ }
    if (id) req.user = await one('SELECT * FROM users WHERE id = ?', [id])
  }
  next()
}

export const requireUser = (req, _res, next) => { if (!req.user) fail(401, 'login_required'); next() }
export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user) fail(401, 'login_required')
  if (!roles.includes(req.user.role)) fail(403, 'forbidden')
  next()
}
