import { Router } from 'express'
import { uploadFileAttachmentHandler } from '../controllers/fileAttachmentsController.js'
import { uploadSingleAsset } from '../lib/uploadConfig.js'

const router = Router()

router.post('/', uploadSingleAsset, uploadFileAttachmentHandler)

export default router
