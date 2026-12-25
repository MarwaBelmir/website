import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { describeFromTemplate, parseRequest } from '../assistant.js'
import { requireRole } from '../auth.js'
import { config } from '../config.js'
import { query } from '../db.js'
import { choice, fail, number, text } from '../http.js'
import { CONDITIONS, DAIRAS, TYPES, findProperties, priceStats } from '../properties.js'

const router = Router()
router.use(rateLimit({
  windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false,
  handler: (_q, res) => res.status(429).json({ error: 'too_many_requests' }),
}))

// What the prediction model was trained on. Anything else gets the local average.
const MODEL_TYPES = ['شقة', 'منزل', 'محل تجاري', 'مكتب']
const MODEL_DISTRICTS = ['وسط المدينة', 'دبدابة', 'حي الانارة', 'حي 220 مسكن', 'حي 400 مسكن', 'حي 1500 مسكن', 'حي الارصاد الجوية',
  'حي البدر', 'المنطقة الزرقاء', 'حي السلام', 'حي النور', 'بشار الجديد', 'الحي الجامعي', 'واكدة']

const parse = (b = {}) => ({
  type: choice(b.type, 'type', TYPES), daira: choice(b.daira, 'daira', DAIRAS),
  neighborhood: text(b.neighborhood, 'neighborhood', { min: 1, max: 150 }),
  area: number(b.area, 'area', { min: 1, max: 1e7 }), bedrooms: number(b.bedrooms, 'bedrooms', { max: 50, int: true }),
  condition: choice(b.condition, 'condition', CONDITIONS), furnished: b.furnished === true,
  price: b.price ? number(b.price, 'price') : 0,
})

// The prediction server sleeps when idle. Pages that offer an estimate call this on opening, so it is awake in time.
let wokenAt = 0
router.post('/wake', (_req, res) => {
  if (config.rentalApi && Date.now() - wokenAt > 5 * 60_000) {
    wokenAt = Date.now()
    fetch(config.rentalApi, { signal: AbortSignal.timeout(75_000) }).then((r) => r.body?.cancel()).catch(() => { wokenAt = 0 })
  }
  res.status(204).end()
})

router.post('/predict', async (req, res) => {
  const p = parse(req.body)
  if (config.rentalApi && p.daira === 'بشار' && MODEL_TYPES.includes(p.type) && MODEL_DISTRICTS.includes(p.neighborhood)) {
    try {
      const r = await fetch(`${config.rentalApi}/predict`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: p.type, district: p.neighborhood, area: p.area, rooms: p.bedrooms, condition: p.condition, furnished: p.furnished ? 'نعم' : 'لا' }),
        signal: AbortSignal.timeout(75_000), // the free server sleeps and needs up to a minute to wake
      })
      const d = r.ok ? await r.json() : null
      if ([d?.price, d?.low, d?.high].every(Number.isFinite)) return res.json({ source: 'model', price: d.price, low: d.low, high: d.high })
      console.warn('Prediction service answered', r.status)
    } catch (err) { console.warn('Prediction service unreachable:', err.message) }
  }
  let stats = await priceStats({ type: p.type, daira: p.daira })
  if (!stats.count) stats = await priceStats({ type: p.type })
  if (!stats.count) fail(404, 'no_estimate')
  res.json({ source: 'local', price: Math.round(stats.avg / 100) * 100, low: stats.min, high: stats.max, count: stats.count })
})

async function askQwen(p) {
  const facts = [`نوع العقار: ${p.type}`, `الحي: ${p.neighborhood}`, `الدائرة: ${p.daira}`, `المساحة: ${p.area} متر مربع`,
    `عدد الغرف: ${p.bedrooms}`, `الحالة: ${p.condition}`, `مفروش: ${p.furnished ? 'نعم' : 'لا'}`]
  if (p.price) facts.push(`الإيجار الشهري: ${p.price} دج`)
  const r = await fetch(`${config.qwen.url}/chat/completions`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.qwen.key}` },
    body: JSON.stringify({ model: config.qwen.model, temperature: 0.7, max_tokens: 400, messages: [
      { role: 'system', content: 'أنت كاتب إعلانات عقارية محترف تكتب بالعربية الفصحى المبسطة بأسلوب جذاب ومقنع.' },
      { role: 'user', content: `اكتب إعلانًا قصيرًا وجذابًا (من 60 إلى 90 كلمة) لعقار للإيجار بالاعتماد على المعلومات التالية فقط:\n${facts.map((f) => `- ${f}`).join('\n')}

التعليمات:
- لا تخترع أي ميزات أو تفاصيل غير مذكورة (مثل المسبح أو الإطلالة أو موقف السيارات).
- إذا كان العقار محلًا تجاريًا أو مكتبًا فاكتب بنبرة تجارية مناسبة ولا تذكر غرف النوم.
- اذكر السعر فقط إذا ورد في المعلومات.
- اختم بدعوة للتواصل.
- أعد نص الإعلان فقط، دون عناوين ودون رموز تنسيق.` },
    ] }),
    signal: AbortSignal.timeout(60_000),
  })
  if (!r.ok) throw new Error(`Qwen answered ${r.status}`)
  const content = (await r.json()).choices?.[0]?.message?.content?.trim()
  if (!content) throw new Error('Qwen sent no text')
  return content
}

router.post('/describe', requireRole('owner', 'admin'), async (req, res) => {
  const p = parse(req.body)
  if (config.qwen.key) {
    try { return res.json({ source: 'qwen', description: await askQwen(p) }) } catch (err) { console.warn('Smart description:', err.message) }
  }
  res.json({ source: 'template', description: describeFromTemplate(p) })
})

router.post('/chat', async (req, res) => {
  const message = text(req.body?.message, 'message', { min: 1, max: 500 })
  const names = (await query('SELECT DISTINCT neighborhood FROM properties')).map((r) => r.neighborhood)
  const { filters, analysis } = parseRequest(message, names)
  const options = { userId: req.user?.id, limit: 6 }

  if (analysis) {
    const [stats, found] = await Promise.all([priceStats(filters), findProperties(filters, { ...options, limit: 3 })])
    return res.json({ kind: 'analysis', filters, stats, ...found })
  }
  if (!Object.keys(filters).length) return res.json({ kind: 'unclear', filters, items: [], total: 0 })

  let found = await findProperties(filters, options)
  const dropped = []
  // Nothing matches everything: relax the least important wish first.
  for (const key of ['furnished', 'minArea', 'neighborhood', 'rooms', 'minPrice', 'maxPrice', 'daira']) {
    if (found.total) break
    if (filters[key] === undefined) continue
    dropped.push(key)
    const rest = Object.fromEntries(Object.entries(filters).filter(([k]) => !dropped.includes(k)))
    if (!Object.keys(rest).length) break
    found = await findProperties(rest, options)
  }
  res.json({ kind: found.total ? (dropped.length ? 'close' : 'match') : 'none', filters, dropped, ...found })
})

export default router
