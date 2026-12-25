import { readdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql2/promise'
import { config } from './config.js'

const dir = new URL('../db/', import.meta.url)

// Runs every db/*.sql file once, in order.
export async function migrate(log = console.log) {
  const { database, ...server } = config.db
  const db = await mysql.createConnection({ ...server, charset: 'utf8mb4', multipleStatements: true })
  try {
    await db.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)
    await db.query(`USE \`${database}\``)
    await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(190) PRIMARY KEY, applied_at DATETIME DEFAULT CURRENT_TIMESTAMP)')
    const [done] = await db.query('SELECT name FROM schema_migrations')
    const applied = new Set(done.map((r) => r.name))
    for (const name of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
      if (applied.has(name)) continue
      if (name.startsWith('001_')) {
        // The SQL export may already have been imported by hand (phpMyAdmin, Workbench).
        const [rows] = await db.query("SHOW TABLES LIKE 'properties'")
        if (rows.length) { await db.query('INSERT INTO schema_migrations (name) VALUES (?)', [name]); continue }
      }
      // DB_NAME decides the database, not the USE line inside the export.
      const sql = (await readFile(new URL(name, dir), 'utf8'))
        .replace(/CREATE DATABASE[\s\S]*?;/i, '').replace(/^USE .*;$/im, '')
      await db.query(sql)
      await db.query('INSERT INTO schema_migrations (name) VALUES (?)', [name])
      log(`Applied ${name}`)
    }
  } finally { await db.end() }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await migrate()
  console.log('Database is up to date.')
}
