import { query } from './db.js'
import { latinDigits } from './http.js'

export const CONDITIONS = ['جيدة', 'متوسطة']
export const TYPES = ['شقة', 'منزل', 'فيلا', 'محل تجاري', 'مكتب', 'مستودع', 'قطعة أرض']
export const DAIRAS = ['بشار', 'القنادسة', 'العبادلة', 'بني ونيف', 'تاغيت', 'لحمر', 'موغل', 'بوكايس', 'المريجة', 'عرق فراج', 'مشرع هواري بومدين']

export const PROMOTED = '(p.is_promoted = 1 AND (p.promoted_until IS NULL OR p.promoted_until > UTC_TIMESTAMP()))'

// First parameter: the signed-in user's id, or 0.
export const SELECT = `SELECT p.*, ${PROMOTED} AS promoted_now, u.name AS owner_name, u.is_verified AS owner_verified,
    (f.user_id IS NOT NULL) AS favorite
  FROM properties p JOIN users u ON u.id = p.owner_id
  LEFT JOIN favorites f ON f.property_id = p.id AND f.user_id = ?`

const imageList = (v) => {
  if (typeof v === 'string') { try { v = JSON.parse(v) } catch { return [] } }
  return Array.isArray(v) ? v : []
}

export const toProperty = (p) => ({
  id: p.id, title: p.title, wilaya: p.wilaya, daira: p.daira, neighborhood: p.neighborhood,
  locationUrl: p.location_url, price: p.price, area: p.area, bedrooms: p.bedrooms, bathrooms: p.bathrooms,
  type: p.type, condition: p.condition, furnished: p.furnished === 'نعم', description: p.description,
  phone: p.phone, images: imageList(p.images), createdAt: p.created_at,
  owner: { id: p.owner_id, name: p.owner_name, isVerified: !!p.owner_verified },
  isFavorite: !!p.favorite, isPromoted: !!p.promoted_now, promotedUntil: p.promoted_until, viewsCount: p.views_count,
})

const like = (s) => `%${s.replace(/[\\%_]/g, '\\$&')}%`

// Turns filters into SQL. Listings at price 0 are "price on call" and never match a price limit.
export function where(f) {
  const sql = ['1 = 1'], params = []
  const add = (s, ...v) => { sql.push(s); params.push(...v) }
  const num = (v) => { const n = Number(latinDigits(v)); return v !== '' && v != null && Number.isFinite(n) ? n : null }

  for (const word of String(f.q ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 8)) {
    add('(p.title LIKE ? OR p.neighborhood LIKE ? OR p.daira LIKE ? OR p.type LIKE ? OR p.description LIKE ?)', ...Array(5).fill(like(word)))
  }
  if (f.type) add('p.type IN (?)', String(f.type).split(','))
  if (f.daira) add('p.daira = ?', String(f.daira))
  if (f.neighborhood) add('p.neighborhood LIKE ?', like(String(f.neighborhood)))
  if (f.condition) add('p.`condition` = ?', String(f.condition))
  if (f.furnished === 'yes' || f.furnished === 'no') add('p.furnished = ?', f.furnished === 'yes' ? 'نعم' : 'لا')
  if (f.ownerId) add('p.owner_id = ?', f.ownerId)
  if (num(f.minPrice) !== null) add('p.price >= ?', num(f.minPrice))
  if (num(f.maxPrice) !== null) add('p.price > 0 AND p.price <= ?', num(f.maxPrice))
  if (num(f.minArea) !== null) add('p.area >= ?', num(f.minArea))
  const rooms = num(f.rooms)
  if (rooms !== null) add(rooms >= 5 ? 'p.bedrooms >= ?' : 'p.bedrooms = ?', rooms)
  return { sql: sql.join(' AND '), params }
}

const ORDER = {
  newest: 'promoted_now DESC, p.created_at DESC, p.id DESC',
  priceAsc: '(p.price = 0), p.price ASC, p.id',
  priceDesc: 'p.price DESC, p.id',
  area: 'p.area DESC, p.id',
}

export async function findProperties(filters, { userId = 0, sort = 'newest', limit = 12, offset = 0 } = {}) {
  const w = where(filters)
  const [rows, [{ total }]] = await Promise.all([
    query(`${SELECT} WHERE ${w.sql} ORDER BY ${Object.hasOwn(ORDER, sort) ? ORDER[sort] : ORDER.newest} LIMIT ? OFFSET ?`, [userId, ...w.params, limit, offset]),
    query(`SELECT COUNT(*) AS total FROM properties p WHERE ${w.sql}`, w.params),
  ])
  return { items: rows.map(toProperty), total }
}

export async function priceStats(filters, excludeId = '') {
  const w = where(filters)
  const [s] = await query(`SELECT COUNT(*) AS count, AVG(p.price) AS avg, MIN(p.price) AS min, MAX(p.price) AS max,
    AVG(CASE WHEN p.area > 0 THEN p.price / p.area END) AS perMeter
    FROM properties p WHERE ${w.sql} AND p.price > 0 AND p.id <> ?`, [...w.params, excludeId])
  return s
}
