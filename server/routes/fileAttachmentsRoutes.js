import { Router } from 'express'
import {
  createFileAttachmentHandler,
  deleteFileAttachmentHandler,
  getFileAttachmentHandler,
  listFileAttachmentsHandler,
  updateFileAttachmentHandler,
  uploadFileAttachmentHandler,
} from '../controllers/fileAttachmentsController.js'
import { uploadSingleAsset } from '../lib/uploadConfig.js'

const router = Router()

router.get('/', listFileAttachmentsHandler)
router.post('/', createFileAttachmentHandler)
router.post('/upload', uploadSingleAsset, uploadFileAttachmentHandler)
router.get('/:id', getFileAttachmentHandler)
router.put('/:id', updateFileAttachmentHandler)
router.delete('/:id', deleteFileAttachmentHandler)

export default router
