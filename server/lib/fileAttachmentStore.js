import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..', '..')
const DATA_DIR = path.join(ROOT_DIR, 'server', 'data')
const DATA_FILE = path.join(DATA_DIR, 'file-attachments.json')
const UPLOAD_ROOT = path.join(ROOT_DIR, 'uploads')

export const STORE_PATHS = {
  ROOT_DIR,
  DATA_DIR,
  DATA_FILE,
  UPLOAD_ROOT,
}

let mutationQueue = Promise.resolve()

async function ensureStoreReady() {
  await mkdir(DATA_DIR, { recursive: true })
  await mkdir(UPLOAD_ROOT, { recursive: true })

  try {
    await readFile(DATA_FILE, 'utf8')
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      throw error
    }

    await writeFile(DATA_FILE, '[]\n', 'utf8')
  }
}

async function readRecords() {
  await ensureStoreReady()
  const raw = await readFile(DATA_FILE, 'utf8')

  if (!raw.trim()) {
    return []
  }

  const parsed = JSON.parse(raw)

  if (!Array.isArray(parsed)) {
    throw new Error('Invalid file attachment store format')
  }

  return parsed
}

async function writeRecords(records) {
  await ensureStoreReady()
  await writeFile(DATA_FILE, `${JSON.stringify(records, null, 2)}\n`, 'utf8')
}

async function mutateRecords(mutator) {
  const operation = mutationQueue.then(async () => {
    const records = await readRecords()
    const result = await mutator(records)

    await writeRecords(records)

    return result
  })

  mutationQueue = operation.catch(() => {})

  return operation
}

function sortByCreatedAtDesc(records) {
  return [...records].sort((left, right) => new Date(right.created_at) - new Date(left.created_at))
}

function matchesFilters(record, filters) {
  if (filters.module && record.module !== filters.module) {
    return false
  }

  if (filters.ref_id !== undefined && record.ref_id !== filters.ref_id) {
    return false
  }

  return true
}

function resolveManagedUploadPath(filePath) {
  if (!filePath || typeof filePath !== 'string' || !filePath.startsWith('/uploads/')) {
    return null
  }

  const absolutePath = path.resolve(ROOT_DIR, `.${filePath}`)

  if (!absolutePath.startsWith(UPLOAD_ROOT)) {
    return null
  }

  return absolutePath
}

export async function listFileAttachments(filters = {}) {
  const records = await readRecords()
  return sortByCreatedAtDesc(records.filter((record) => matchesFilters(record, filters)))
}

export async function getFileAttachmentById(id) {
  const records = await readRecords()
  return records.find((record) => record.id === id) ?? null
}

export async function createFileAttachment(payload) {
  return mutateRecords((records) => {
    const nextId = records.reduce((maxId, record) => Math.max(maxId, Number(record.id) || 0), 0) + 1
    const nextRecord = {
      id: nextId,
      ...payload,
      created_at: new Date().toISOString(),
    }

    records.push(nextRecord)

    return nextRecord
  })
}

export async function updateFileAttachmentById(id, payload) {
  return mutateRecords((records) => {
    const index = records.findIndex((record) => record.id === id)

    if (index === -1) {
      return null
    }

    records[index] = {
      ...records[index],
      ...payload,
    }

    return records[index]
  })
}

export async function deleteFileAttachmentById(id) {
  return mutateRecords((records) => {
    const index = records.findIndex((record) => record.id === id)

    if (index === -1) {
      return null
    }

    const [removed] = records.splice(index, 1)
    return removed
  })
}

export async function removeStoredFile(filePath) {
  const targetPath = resolveManagedUploadPath(filePath)

  if (!targetPath) {
    return false
  }

  try {
    await unlink(targetPath)
    return true
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return false
    }

    throw error
  }
}
