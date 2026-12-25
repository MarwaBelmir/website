import { randomUUID } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import { requireRole } from '../auth.js'
import { config } from '../config.js'
import { fail } from '../http.js'

const router = Router()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 6 } })

// The file's own first bytes decide its type, not the name or the header sent with it.
function extension(b) {
  if (b.length < 12) return null
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg'
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png'
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp'
  return null
}

router.post('/', requireRole('owner', 'admin'), upload.array('images', 6), async (req, res) => {
  const files = (req.files ?? []).map((f) => ({ data: f.buffer, ext: extension(f.buffer) }))
  if (!files.length || files.some((f) => !f.ext)) fail(422, 'bad_image', 'images')
  const urls = await Promise.all(files.map(async (f) => {
    const name = `${randomUUID()}.${f.ext}`
    await writeFile(join(config.uploadsDir, name), f.data)
    return `/uploads/${name}`
  }))
  res.status(201).json({ urls })
})

export default router
