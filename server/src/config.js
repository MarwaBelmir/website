import { fileURLToPath } from 'node:url'

try { process.loadEnvFile(fileURLToPath(new URL('../../.env', import.meta.url))) } catch { /* real environment variables are enough */ }

const e = process.env
export const config = {
  production: e.NODE_ENV === 'production',
  port: Number(e.PORT || 4080),
  jwtSecret: e.JWT_SECRET,
  cookieSecure: e.COOKIE_SECURE === 'true',
  demoAccounts: e.DEMO_ACCOUNTS === 'true',
  db: {
    host: e.DB_HOST || '127.0.0.1',
    port: Number(e.DB_PORT || 3306),
    user: e.DB_USER || 'root',
    password: e.DB_PASSWORD || '',
    database: e.DB_NAME || 'ijar_plus_bechar',
  },
  rentalApi: e.RENTAL_API_URL || '',
  qwen: {
    key: e.DASHSCOPE_API_KEY || '',
    url: e.QWEN_BASE_URL || 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    model: e.QWEN_MODEL || 'qwen-plus',
  },
  uploadsDir: e.UPLOADS_DIR || fileURLToPath(new URL('../uploads', import.meta.url)),
  clientDir: fileURLToPath(new URL('../../client/dist', import.meta.url)),
}
if (!config.jwtSecret) throw new Error('JWT_SECRET is missing. Run "npm run setup" first.')
if (!/^\w+$/.test(config.db.database)) throw new Error('DB_NAME may only contain letters, digits and _.')
