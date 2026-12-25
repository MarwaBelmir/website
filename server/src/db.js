import mysql from 'mysql2/promise'
import { config } from './config.js'

// Dates are stored and read as UTC.
export const pool = mysql.createPool({
  ...config.db, charset: 'utf8mb4', timezone: 'Z', decimalNumbers: true, connectionLimit: 10,
})
pool.pool.on('connection', (c) => c.query("SET time_zone = '+00:00'"))

export const query = async (sql, params = []) => (await pool.query(sql, params))[0]
export const one = async (sql, params) => (await query(sql, params))[0] ?? null
