// Creates .env with random secrets. Never touches an existing .env.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'

const env = new URL('../.env', import.meta.url)
if (existsSync(env)) {
  console.log('.env already exists, keeping it.')
} else {
  const text = readFileSync(new URL('../.env.example', import.meta.url), 'utf8')
    .replace(/^JWT_SECRET=$/m, `JWT_SECRET=${randomBytes(32).toString('hex')}`)
    .replace(/^DB_PASSWORD=$/m, `DB_PASSWORD=${randomBytes(12).toString('hex')}`)
  writeFileSync(env, text, { mode: 0o600 })
  console.log('.env created.')
}
