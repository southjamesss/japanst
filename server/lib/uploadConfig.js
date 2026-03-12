import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import multer from 'multer'
import { STORE_PATHS } from './fileAttachmentStore.js'

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.svg',
  '.mp4',
  '.mov',
  '.avi',
  '.webm',
  '.mkv',
  '.pdf',
  '.zip',
])

function isAllowedMimeType(mimeType) {
  const normalizedMimeType = String(mimeType || '')

  return (
    normalizedMimeType.startsWith('image/') ||
    normalizedMimeType.startsWith('video/') ||
    normalizedMimeType === 'application/pdf' ||
    normalizedMimeType === 'application/zip' ||
    normalizedMimeType === 'application/x-zip-compressed'
  )
}

export function sanitizeSegment(value, fallback = 'misc') {
  const sanitized = String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return sanitized || fallback
}

function createSafeFilename(originalName) {
  const extension = path.extname(originalName).toLowerCase()
  const baseName = path
    .basename(originalName, extension)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)

  return `${Date.now()}-${randomUUID().slice(0, 8)}-${baseName || 'file'}${extension}`
}

const storage = multer.diskStorage({
  destination: async (req, _file, callback) => {
    try {
      const moduleName = sanitizeSegment(req.body.module, 'misc')
      const destinationPath = path.join(STORE_PATHS.UPLOAD_ROOT, moduleName)

      await mkdir(destinationPath, { recursive: true })
      callback(null, destinationPath)
    } catch (error) {
      callback(error)
    }
  },
  filename: (_req, file, callback) => {
    callback(null, createSafeFilename(file.originalname))
  },
})

function fileFilter(_req, file, callback) {
  const extension = path.extname(file.originalname).toLowerCase()

  if (isAllowedMimeType(file.mimetype) || ALLOWED_EXTENSIONS.has(extension)) {
    callback(null, true)
    return
  }

  const error = new Error('Only image, video, PDF, and ZIP files are allowed')
  error.statusCode = 400
  callback(error)
}

export function buildPublicUploadPath(moduleName, fileName) {
  return `/uploads/${sanitizeSegment(moduleName, 'misc')}/${fileName}`
}

export const uploadSingleAsset = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024,
  },
}).single('file')
