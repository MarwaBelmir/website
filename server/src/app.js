import { existsSync } from 'node:fs'
import { join } from 'node:path'
import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import { loadUser } from './auth.js'
import { config } from './config.js'
import { HttpError } from './http.js'
import admin from './routes/admin.js'
import ai from './routes/ai.js'
import auth from './routes/auth.js'
import bookings from './routes/bookings.js'
import messages from './routes/messages.js'
import properties from './routes/properties.js'
import uploads from './routes/uploads.js'

export const app = express()
app.set('trust proxy', 1)

app.use(helmet({
  contentSecurityPolicy: { directives: { 'img-src': ["'self'", 'data:', 'blob:', 'https:', 'http:'], 'upgrade-insecure-requests': null } },
  strictTransportSecurity: config.cookieSecure,
}))
app.use('/uploads', express.static(config.uploadsDir, { maxAge: '30d', immutable: true, index: false }))

const api = express.Router()
api.use(express.json({ limit: '100kb' }), cookieParser(), loadUser)
api.get('/config', (_req, res) => res.json({ demoAccounts: config.demoAccounts }))
api.use('/auth', auth)
api.use('/properties', properties)
api.use('/bookings', bookings)
api.use('/messages', messages)
api.use('/admin', admin)
api.use('/ai', ai)
api.use('/uploads', uploads)
api.use((_req, res) => res.status(404).json({ error: 'not_found' }))
app.use('/api', api)

if (existsSync(config.clientDir)) {
  app.use(express.static(config.clientDir))
  app.get('/{*path}', (_req, res) => res.sendFile(join(config.clientDir, 'index.html')))
}

app.use((err, _req, res, _next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.code, field: err.field })
  if (err.name === 'MulterError') return res.status(422).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'image_too_big' : 'too_many_images', field: 'images' })
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: 'bad_request' })
  console.error(err)
  res.status(500).json({ error: 'server_error' })
})
