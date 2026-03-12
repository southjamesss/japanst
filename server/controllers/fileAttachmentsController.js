import {
  createFileAttachment,
  deleteFileAttachmentById,
  getFileAttachmentById,
  listFileAttachments,
  removeStoredFile,
  updateFileAttachmentById,
} from '../lib/fileAttachmentStore.js'
import { buildPublicUploadPath, sanitizeSegment } from '../lib/uploadConfig.js'

function createHttpError(statusCode, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

function parseIntegerField(value, fieldName, { required = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) {
      throw createHttpError(400, `${fieldName} is required`)
    }

    return null
  }

  const parsed = Number(value)

  if (!Number.isInteger(parsed)) {
    throw createHttpError(400, `${fieldName} must be an integer`)
  }

  return parsed
}

function parseStringField(value, fieldName, { required = false } = {}) {
  if (value === undefined || value === null) {
    if (required) {
      throw createHttpError(400, `${fieldName} is required`)
    }

    return null
  }

  const normalized = String(value).trim()

  if (!normalized) {
    if (required) {
      throw createHttpError(400, `${fieldName} is required`)
    }

    return null
  }

  return normalized
}

function parseCreatePayload(body) {
  return {
    module: parseStringField(body.module, 'module', { required: true }),
    ref_id: parseIntegerField(body.ref_id, 'ref_id', { required: true }),
    file_name: parseStringField(body.file_name, 'file_name', { required: true }),
    file_path: parseStringField(body.file_path, 'file_path', { required: true }),
    file_type: parseStringField(body.file_type, 'file_type', { required: true }),
    file_size: parseIntegerField(body.file_size, 'file_size', { required: true }),
    uploaded_by: parseIntegerField(body.uploaded_by, 'uploaded_by'),
  }
}

function parseUpdatePayload(body) {
  const payload = {}

  if (Object.hasOwn(body, 'module')) {
    payload.module = parseStringField(body.module, 'module', { required: true })
  }

  if (Object.hasOwn(body, 'ref_id')) {
    payload.ref_id = parseIntegerField(body.ref_id, 'ref_id', { required: true })
  }

  if (Object.hasOwn(body, 'file_name')) {
    payload.file_name = parseStringField(body.file_name, 'file_name', { required: true })
  }

  if (Object.hasOwn(body, 'file_path')) {
    payload.file_path = parseStringField(body.file_path, 'file_path', { required: true })
  }

  if (Object.hasOwn(body, 'file_type')) {
    payload.file_type = parseStringField(body.file_type, 'file_type', { required: true })
  }

  if (Object.hasOwn(body, 'file_size')) {
    payload.file_size = parseIntegerField(body.file_size, 'file_size', { required: true })
  }

  if (Object.hasOwn(body, 'uploaded_by')) {
    payload.uploaded_by = parseIntegerField(body.uploaded_by, 'uploaded_by')
  }

  if (!Object.keys(payload).length) {
    throw createHttpError(400, 'At least one field is required to update')
  }

  return payload
}

function parseRecordId(value) {
  const id = Number(value)

  if (!Number.isInteger(id)) {
    throw createHttpError(400, 'id must be an integer')
  }

  return id
}

export async function listFileAttachmentsHandler(req, res, next) {
  try {
    const filters = {}

    if (req.query.module) {
      filters.module = String(req.query.module).trim()
    }

    if (req.query.ref_id) {
      filters.ref_id = parseIntegerField(req.query.ref_id, 'ref_id', { required: true })
    }

    const records = await listFileAttachments(filters)

    res.json({ data: records })
  } catch (error) {
    next(error)
  }
}

export async function getFileAttachmentHandler(req, res, next) {
  try {
    const id = parseRecordId(req.params.id)
    const record = await getFileAttachmentById(id)

    if (!record) {
      throw createHttpError(404, 'File attachment not found')
    }

    res.json({ data: record })
  } catch (error) {
    next(error)
  }
}

export async function createFileAttachmentHandler(req, res, next) {
  try {
    const payload = parseCreatePayload(req.body)
    const record = await createFileAttachment(payload)

    res.status(201).json({
      message: 'File attachment created successfully',
      data: record,
    })
  } catch (error) {
    next(error)
  }
}

export async function updateFileAttachmentHandler(req, res, next) {
  try {
    const id = parseRecordId(req.params.id)
    const payload = parseUpdatePayload(req.body)
    const record = await updateFileAttachmentById(id, payload)

    if (!record) {
      throw createHttpError(404, 'File attachment not found')
    }

    res.json({
      message: 'File attachment updated successfully',
      data: record,
    })
  } catch (error) {
    next(error)
  }
}

export async function deleteFileAttachmentHandler(req, res, next) {
  try {
    const id = parseRecordId(req.params.id)
    const record = await deleteFileAttachmentById(id)

    if (!record) {
      throw createHttpError(404, 'File attachment not found')
    }

    await removeStoredFile(record.file_path)

    res.json({
      message: 'File attachment deleted successfully',
    })
  } catch (error) {
    next(error)
  }
}

export async function uploadFileAttachmentHandler(req, res, next) {
  try {
    if (!req.file) {
      throw createHttpError(400, 'file is required')
    }

    const moduleName = parseStringField(req.body.module, 'module', { required: true })
    const payload = {
      module: moduleName,
      ref_id: parseIntegerField(req.body.ref_id, 'ref_id', { required: true }),
      file_name: parseStringField(req.body.file_name, 'file_name') || req.file.originalname,
      file_path: buildPublicUploadPath(sanitizeSegment(moduleName, 'misc'), req.file.filename),
      file_type: req.file.mimetype || 'application/octet-stream',
      file_size: req.file.size,
      uploaded_by: parseIntegerField(req.body.uploaded_by, 'uploaded_by'),
    }
    const record = await createFileAttachment(payload)

    res.status(201).json({
      message: 'File uploaded successfully',
      data: record,
    })
  } catch (error) {
    if (req.file) {
      await removeStoredFile(buildPublicUploadPath(sanitizeSegment(req.body.module, 'misc'), req.file.filename))
    }

    next(error)
  }
}
