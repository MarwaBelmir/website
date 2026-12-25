import { t } from './i18n.js'

export class ApiError extends Error {
  constructor(code, field, status) { super(code); this.code = code; this.field = field; this.status = status }
}

export async function api(path, { method = 'GET', body } = {}) {
  const form = body instanceof FormData
  let res
  try {
    res = await fetch(`/api${path}`, {
      method, body: form ? body : body && JSON.stringify(body),
      headers: body && !form ? { 'Content-Type': 'application/json' } : {},
    })
  } catch { throw new ApiError('offline') }
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(data?.error ?? 'server_error', data?.field, res.status)
  return data
}

export function errorText(err) {
  const text = t(`error.${err.code ?? 'server_error'}`)
  const field = err.field && ['invalid_field', 'required_field'].includes(err.code) ? t(`field.${err.field}`) : ''
  return field ? `${text}: ${field}` : text
}
