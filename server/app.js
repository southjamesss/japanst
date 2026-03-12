import express from 'express'
import fileAttachmentsRoutes from './routes/fileAttachmentsRoutes.js'
import uploadRoutes from './routes/uploadRoutes.js'
import { STORE_PATHS } from './lib/fileAttachmentStore.js'

const app = express()
const port = Number(process.env.PORT) || 3000

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*')
  res.header('Access-Control-Allow-Headers', 'Content-Type')
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')

  if (req.method === 'OPTIONS') {
    res.sendStatus(204)
    return
  }

  next()
})

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use('/uploads', express.static(STORE_PATHS.UPLOAD_ROOT))

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  })
})

app.use('/file-attachments', fileAttachmentsRoutes)
app.use('/upload', uploadRoutes)

app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  })
})

app.use((error, _req, res, next) => {
  void next
  const statusCode = Number(error.statusCode) || (error.name === 'MulterError' ? 400 : 500)
  const message =
    error.code === 'LIMIT_FILE_SIZE'
      ? 'File size exceeds the 100 MB limit'
      : error.message || 'Internal server error'

  res.status(statusCode).json({
    message,
  })
})

app.listen(port, () => {
  console.log(`File attachments API listening on http://localhost:${port}`)
})
