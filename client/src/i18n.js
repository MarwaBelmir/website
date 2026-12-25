import { reactive, watchEffect } from 'vue'
import { messages, values } from './messages.js'

export const LOCALES = [['ar', 'العربية'], ['en', 'English'], ['fr', 'Français']]
const codes = LOCALES.map(([c]) => c)
let saved
try { saved = localStorage.getItem('ijar.locale') } catch { /* storage blocked */ }

export const i18n = reactive({ locale: codes.includes(saved) ? saved : 'ar' })
watchEffect(() => {
  document.documentElement.lang = i18n.locale
  document.documentElement.dir = i18n.locale === 'ar' ? 'rtl' : 'ltr'
  try { localStorage.setItem('ijar.locale', i18n.locale) } catch { /* storage blocked */ }
})

const pick = (row) => row?.[codes.indexOf(i18n.locale)]
export const t = (key, params = {}) => (pick(messages[key]) ?? key).replace(/\{(\w+)\}/g, (_, k) => params[k] ?? '')

// Database values are Arabic; this is only how they are displayed.
export const tv = (value) => (i18n.locale === 'ar' ? value : values[value]?.[i18n.locale === 'en' ? 0 : 1] ?? value)

export const num = (n) => new Intl.NumberFormat(i18n.locale === 'fr' ? 'fr-FR' : 'en-US', { maximumFractionDigits: 0 }).format(n)
export const money = (n) => `${num(n)} ${t('currency')}`
const dateLocale = () => ({ ar: 'ar-DZ', en: 'en-GB', fr: 'fr-FR' })[i18n.locale]
export const date = (d, options = { dateStyle: 'medium' }) =>
  new Intl.DateTimeFormat(dateLocale(), { ...options, ...(String(d).length === 10 && { timeZone: 'UTC' }) }).format(new Date(d))

const hasRooms = (p) => ['شقة', 'منزل', 'فيلا'].includes(p.type) && p.bedrooms > 0
export const isArabic = (s) => /[\u0600-\u06ff]/.test(s ?? '')

// In English and French, an Arabic title is replaced by one built from the listing's own fields.
export function titleOf(p) {
  if (i18n.locale === 'ar' || !isArabic(p.title)) return p.title
  return t('listing.title', { type: tv(p.type) + (hasRooms(p) ? ` F${p.bedrooms}` : ''), place: tv(p.neighborhood) })
}
export const showRooms = hasRooms
