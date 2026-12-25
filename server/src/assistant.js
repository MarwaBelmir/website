import { latinDigits } from './http.js'
import { DAIRAS } from './properties.js'

export const normalize = (s) => latinDigits(s).toLowerCase()
  .replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/(\d)[\s,.](?=\d{3}(?!\d))/g, '$1').replace(/\s+/g, ' ').trim()

const TYPE_WORDS = [
  ['محل تجاري', /محل|متجر|\bshops?\b|\bstore\b|local commercial|\blocaux\b|\bmagasin/],
  ['مكتب', /مكتب|مكاتب|\boffices?\b|\bbureaux?\b/],
  ['فيلا', /فيلا|فيلات|\bvillas?\b/],
  ['مستودع', /مستودع|مخزن|\bwarehouses?\b|\bentrepots?\b|\bhangars?\b/],
  ['قطعة أرض', /قطعه ارض|اراضي|\bland\b|\bplots?\b|\bterrains?\b/],
  ['شقة', /شقه|شقق|\bapartments?\b|\bflats?\b|\bappartements?\b|\bappart\b/],
  ['منزل', /منزل|منازل|(?:^| )دار(?: |$)|بيت|\bhouses?\b|\bmaisons?\b/],
]
const DAIRA_LATIN = {
  بشار: /\bbechar\b/, القنادسة: /\bkenadsa\b/, العبادلة: /\babadla\b/, 'بني ونيف': /\bbeni ounif\b/, تاغيت: /\btaghit\b/,
  لحمر: /\blahmar\b/, موغل: /\bmogheul\b/, بوكايس: /\bboukais\b/, المريجة: /\bmeridja\b/, 'عرق فراج': /\berg ferradj\b/,
  'مشرع هواري بومدين': /\bmechraa houari boumediene\b/,
}

// Reads a free-text request in Arabic, French or English into search filters.
export function parseRequest(message, neighborhoods = []) {
  const s = normalize(message)
  const f = {}

  const types = TYPE_WORDS.filter(([, re]) => re.test(s)).map(([t]) => t)
  if (types.length) f.type = types.join(',')

  const rooms = s.match(/\bf\s?([1-9])\b/) ?? s.match(/\b([1-9])\s*(?:غرف|rooms?|bedrooms?|pieces?|chambres?)/)
  if (rooms) f.rooms = Number(rooms[1])
  else if (/غرفتين|غرفتان/.test(s)) f.rooms = 2
  else if (/(ثلاث|ثلاثه) غرف/.test(s)) f.rooms = 3
  else if (/(اربع|اربعه) غرف/.test(s)) f.rooms = 4
  else if (/(خمس|خمسه) غرف/.test(s)) f.rooms = 5

  if (/(غير|بدون|بلا)\s*(مفروش|اثاث|موثث)|unfurnished|non[ -]meuble/.test(s)) f.furnished = 'no'
  else if (/مفروش|موثث|مجهز|furnished|meuble/.test(s)) f.furnished = 'yes'

  const near = neighborhoods
    .map((n) => [n, normalize(n).replace(/^حي /, '')])
    .filter(([, n]) => n.length > 2 && s.includes(n)).sort((a, b) => b[1].length - a[1].length)[0]
  if (near) f.neighborhood = near[0]
  const daira = DAIRAS.find((d) => d !== 'بشار' && (s.includes(normalize(d)) || DAIRA_LATIN[d].test(s)))
  if (daira) f.daira = daira
  else if (!near && /بشار|\bbechar\b/.test(s) && !/ولايه|wilaya/.test(s)) f.daira = 'بشار'

  const area = s.match(/(\d+)\s*(?:م2|م²|متر|m2|m²|sqm|metres?|meters?)/)
  if (area) f.minArea = Number(area[1])

  // "2 مليون" in everyday Algerian speech is 2 million centimes, so 20,000 DZD.
  const million = s.match(/(\d+(?:\.\d+)?)\s*(?:مليون|ملايين|millions?)/)
  const amounts = [...s.matchAll(/\d{4,7}/g)].map((m) => Number(m[0])).filter((n) => n >= 3000)
  const amount = million ? Number(million[1]) * 10_000 : amounts[0]
  if (!million && amounts.length > 1) { f.minPrice = Math.min(...amounts); f.maxPrice = Math.max(...amounts) }
  else if (amount) f[/(اكثر من|فوق|ابتداء من|\bover\b|\babove\b|\bmore than\b|plus de|a partir de)\s*\d*\s*$/.test(s.slice(0, s.indexOf(million ? million[0] : String(amount)))) ? 'minPrice' : 'maxPrice'] = amount

  return { filters: f, analysis: /تحليل|متوسط (ال)?(سعر|اسعار|ايجار|كراء)|اسعار|analy|average|moyenne|\bprix (moyen|du marche)|market price/.test(s) }
}

const FIXED = 'لا تتردد في التواصل الآن للاستفسار أو تحديد موعد للمعاينة.'

// Used when no Qwen key is set. It states only what the owner typed in.
export function describeFromTemplate(p) {
  const business = ['محل تجاري', 'مكتب', 'مستودع'].includes(p.type)
  const land = p.type === 'قطعة أرض'
  const place = `${p.neighborhood}${p.daira === 'بشار' ? ' بمدينة بشار' : `، دائرة ${p.daira}، ولاية بشار`}`
  const price = p.price > 0
    ? `بسعر شهري قدره ${Math.round(p.price).toLocaleString('fr-FR').replace(/\s/g, ' ')} دج.`
    : 'والإيجار الشهري يُتفق عليه مباشرة عند التواصل.'
  const rooms = !business && !land && p.bedrooms ? `، بصيغة F${p.bedrooms}` : ''
  return [
    business ? `فرصة لأصحاب المشاريع والأنشطة المهنية: ${p.type} للكراء الشهري في ${place}.` : `${p.type} للكراء الشهري في ${place}${rooms}.`,
    p.area > 0 ? `المساحة ${p.area} متر مربع${land ? '' : `، والحالة ${p.condition}`}.` : land ? '' : `الحالة ${p.condition}.`,
    land ? '' : p.furnished ? 'العقار مفروش وجاهز للاستعمال.' : business ? '' : 'العقار غير مفروش، ما يمنحك حرية ترتيبه حسب ذوقك واحتياجاتك.',
    price, FIXED,
  ].filter(Boolean).join(' ')
}
