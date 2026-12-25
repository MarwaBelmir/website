// Errors carry a code; the client turns it into Arabic, English or French.
export class HttpError extends Error {
  constructor(status, code, field) { super(code); this.status = status; this.code = code; this.field = field }
}
export const fail = (status, code, field) => { throw new HttpError(status, code, field) }

// Accepts digits typed on an Arabic keyboard.
export const latinDigits = (s) => String(s ?? '')
  .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.')

export function text(value, field, { min = 0, max = 255 } = {}) {
  if (value != null && typeof value !== 'string') fail(422, 'invalid_field', field)
  const s = (value ?? '').trim()
  if (s.length < min || s.length > max) fail(422, s ? 'invalid_field' : 'required_field', field)
  return s
}
export function number(value, field, { min = 0, max = 1e9, int = false } = {}) {
  const s = latinDigits(value).trim()
  const n = Number(s)
  if (s === '' || !Number.isFinite(n) || n < min || n > max || (int && !Number.isInteger(n))) fail(422, 'invalid_field', field)
  return n
}
export function choice(value, field, options) {
  if (!options.includes(value)) fail(422, 'invalid_field', field)
  return value
}
export function phoneNumber(value, field, required = false) {
  const s = text(latinDigits(value), field, { min: required ? 1 : 0, max: 40 })
  if (s && !/^\+?[\d\s().-]{8,20}$/.test(s)) fail(422, 'invalid_field', field)
  return s || null
}
