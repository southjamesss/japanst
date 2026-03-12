import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import API_URL, { APP_NAME, resolveUploadUrl } from './lib/api'
import { deleteFileAttachment, getFileAttachments, uploadFileAttachment } from './lib/fileAttachmentsApi'

const STORAGE_KEY = 'japanst-auth-session'
const MOCK_CREDENTIALS = {
  username: '01',
  password: '01',
}
const UPLOAD_CONTEXT = {
  module: 'media-vault',
  ref_id: 1,
  uploaded_by: 1,
}
const ACCEPTED_FILE_TYPES = 'image/*,video/*,.pdf,.zip'

function readSession() {
  return localStorage.getItem(STORAGE_KEY) === 'authenticated'
}

function getCurrentPath() {
  const path = window.location.pathname || '/'
  const isAuthenticated = readSession()

  if (path === '/') {
    return isAuthenticated ? '/home' : '/login'
  }

  if (path === '/login') {
    return isAuthenticated ? '/home' : '/login'
  }

  if (path === '/home') {
    return isAuthenticated ? '/home' : '/login'
  }

  return isAuthenticated ? '/home' : '/login'
}

function navigateTo(path, replace = false) {
  const method = replace ? 'replaceState' : 'pushState'
  window.history[method]({}, '', path)
}

function runViewTransition(update) {
  if (typeof document === 'undefined' || !document.startViewTransition) {
    update()
    return
  }

  document.startViewTransition(() => {
    flushSync(() => {
      update()
    })
  })
}

function formatBytes(bytes) {
  if (bytes < 1024) {
    return `${bytes} B`
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }

  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

function getAssetKind(mime = '') {
  if (mime.startsWith('video/')) {
    return 'video'
  }

  if (mime.startsWith('image/')) {
    return 'image'
  }

  if (mime === 'application/pdf') {
    return 'pdf'
  }

  return 'file'
}

function getAssetLabel(asset) {
  if (asset.kind === 'video') {
    return 'VIDEO'
  }

  if (asset.kind === 'image') {
    return 'IMAGE'
  }

  if (asset.kind === 'pdf') {
    return 'PDF'
  }

  return 'FILE'
}

function normalizeAssetRecord(record) {
  const mime = record.file_type || 'application/octet-stream'
  const size = Number(record.file_size) || 0

  return {
    id: record.id,
    module: record.module,
    refId: record.ref_id,
    uploadedBy: record.uploaded_by,
    createdAt: record.created_at,
    name: record.file_name || 'untitled-file',
    mime,
    size,
    kind: getAssetKind(mime),
    sizeLabel: formatBytes(size),
    url: resolveUploadUrl(record.file_path || ''),
  }
}

function getErrorMessage(error, fallbackMessage) {
  if (!(error instanceof Error)) {
    return fallbackMessage
  }

  if (error.message === 'Failed to fetch') {
    return `${fallbackMessage} ตรวจสอบ API server และ VITE_API_URL`
  }

  return `${fallbackMessage} (${error.message})`
}

function createUploadPayload(file) {
  const formData = new FormData()

  formData.append('module', UPLOAD_CONTEXT.module)
  formData.append('ref_id', String(UPLOAD_CONTEXT.ref_id))
  formData.append('uploaded_by', String(UPLOAD_CONTEXT.uploaded_by))
  formData.append('file_name', file.name)
  formData.append('file', file)

  return formData
}

async function downloadAsset(asset) {
  try {
    const response = await fetch(asset.url)

    if (!response.ok) {
      throw new Error(`Download failed with status ${response.status}`)
    }

    const blob = await response.blob()
    const objectUrl = URL.createObjectURL(blob)
    const anchor = document.createElement('a')

    anchor.href = objectUrl
    anchor.download = asset.name
    anchor.click()

    setTimeout(() => {
      URL.revokeObjectURL(objectUrl)
    }, 0)
  } catch {
    window.open(asset.url, '_blank', 'noopener,noreferrer')
  }
}

function NavPills({ activePath, onNavigate }) {
  const items = [
    { label: 'LOGIN', path: '/login' },
    { label: 'HOME', path: '/home' },
    { label: 'SESSION', path: null },
  ]

  return (
    <nav className="mx-auto flex w-full max-w-[30rem] items-center justify-between rounded-full border border-white/10 bg-black/25 p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur">
      {items.map((item) => {
        const isActive = item.path === activePath
        const commonClassName =
          'flex-1 rounded-full px-4 py-4 text-center text-sm font-black uppercase tracking-[0.34em] transition sm:text-base'

        if (!item.path) {
          return (
            <span key={item.label} className={`${commonClassName} text-[#d1a8ae]`}>
              {item.label}
            </span>
          )
        }

        return (
          <button
            key={item.label}
            className={`${commonClassName} ${
              isActive
                ? 'bg-[#f5ece8] text-[#170304] shadow-[0_10px_24px_rgba(0,0,0,0.24)]'
                : 'text-[#d1a8ae]'
            } duration-300 ease-out hover:-translate-y-0.5 hover:bg-white/10 active:translate-y-0 active:scale-[0.985]`}
            onClick={() => onNavigate(item.path)}
            type="button"
          >
            {item.label}
          </button>
        )
      })}
    </nav>
  )
}

function Shell({ action, activePath, children, onNavigate }) {
  return (
    <main className="min-h-screen bg-[#140304] p-2 text-white sm:p-3">
      <div className="page-shell relative mx-auto flex min-h-[calc(100vh-1rem)] max-w-[2000px] flex-col overflow-hidden rounded-[2.6rem] border border-white/10 bg-[linear-gradient(145deg,#4a090f_0%,#1b0305_45%,#090102_100%)] px-5 py-6 shadow-[0_32px_100px_rgba(0,0,0,0.45)] sm:min-h-[calc(100vh-1.5rem)] sm:rounded-[3.2rem] sm:px-8 sm:py-8 lg:px-10 lg:py-9">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(196,50,66,0.24),transparent_20%),radial-gradient(circle_at_74%_24%,rgba(127,18,29,0.22),transparent_24%),radial-gradient(circle_at_60%_72%,rgba(0,0,0,0.34),transparent_30%),radial-gradient(circle_at_12%_90%,rgba(164,28,40,0.16),transparent_18%)]" />

        <header className="relative z-10 grid gap-4 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
          <div className="justify-self-start text-3xl font-black uppercase tracking-tight text-white sm:text-4xl">
            {APP_NAME}
          </div>
          <NavPills activePath={activePath} onNavigate={onNavigate} />
          <div className="justify-self-start lg:justify-self-end">{action}</div>
        </header>

        <div className="relative z-10 flex flex-1 items-center py-6 sm:py-8 lg:py-10">{children}</div>
      </div>
    </main>
  )
}

function StatPill({ label, value }) {
  return (
    <div className="rounded-full border border-white/10 bg-[linear-gradient(180deg,#8d1320_0%,#5f0a12_100%)] px-8 py-4 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
      <p className="text-[0.7rem] font-semibold uppercase tracking-[0.34em] text-[#f3c7cd]">{label}</p>
      <p className="mt-2 text-lg font-bold sm:text-xl">{value}</p>
    </div>
  )
}

function PreviewStage({ asset, onDownload, onOpenPicker }) {
  if (!asset) {
    return (
      <div className="rounded-[2.6rem] border border-white/10 bg-[rgba(255,255,255,0.04)] p-8 shadow-[0_22px_55px_rgba(0,0,0,0.18)]">
        <p className="text-sm font-semibold uppercase tracking-[0.55em] text-[#f0c4ca]">PREVIEW STAGE</p>
        <div className="mt-8 rounded-[2.1rem] border border-dashed border-white/15 bg-[rgba(0,0,0,0.18)] px-8 py-16 text-center">
          <p className="text-2xl font-black text-white sm:text-4xl">เพิ่มไฟล์แรกเพื่อเปิดพื้นที่แชร์</p>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-[#e7ccd0] sm:text-xl">
            รองรับวิดีโอ, รูปภาพ, PDF และไฟล์ทั่วไป พร้อมพื้นที่ preview และปุ่มดาวน์โหลดในหน้าเดียว.
          </p>
          <button
            className="mt-8 rounded-full bg-slate-100 px-8 py-4 text-lg font-black uppercase tracking-[0.28em] text-slate-900 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-white active:translate-y-0 active:scale-[0.985]"
            onClick={onOpenPicker}
            type="button"
          >
            UPLOAD FILES
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-[2.6rem] border border-white/10 bg-[rgba(255,255,255,0.04)] p-5 shadow-[0_22px_55px_rgba(0,0,0,0.18)] sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.55em] text-[#f0c4ca]">{getAssetLabel(asset)} PREVIEW</p>
          <h3 className="mt-4 text-2xl font-black text-white sm:text-4xl">{asset.name}</h3>
          <p className="mt-4 text-base text-[#e7ccd0] sm:text-lg">
            {asset.sizeLabel} • {asset.mime}
          </p>
        </div>
        <button
          className="rounded-full bg-[#8e1420] px-6 py-3 text-sm font-black uppercase tracking-[0.28em] text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-[#a01927] active:translate-y-0 active:scale-[0.985] sm:px-8 sm:text-base"
          onClick={() => onDownload(asset)}
          type="button"
        >
          DOWNLOAD
        </button>
      </div>

      <div className="mt-6 overflow-hidden rounded-[2rem] border border-white/10 bg-[rgba(0,0,0,0.28)]">
        {asset.kind === 'video' ? (
          <video className="h-[24rem] w-full bg-black object-cover sm:h-[32rem]" controls src={asset.url} />
        ) : null}

        {asset.kind === 'image' ? (
          <img alt={asset.name} className="h-[24rem] w-full object-cover sm:h-[32rem]" src={asset.url} />
        ) : null}

        {asset.kind === 'pdf' ? (
          <iframe className="h-[24rem] w-full bg-white sm:h-[32rem]" src={asset.url} title={asset.name} />
        ) : null}

        {asset.kind === 'file' ? (
          <div className="flex h-[24rem] flex-col items-center justify-center px-8 text-center sm:h-[32rem]">
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.5em] text-[#f0c4ca]">FILE READY</p>
            <p className="mt-5 text-3xl font-black text-white sm:text-5xl">{asset.name}</p>
            <p className="mt-5 max-w-2xl text-base leading-8 text-[#e7ccd0] sm:text-xl">
              ไฟล์ประเภทนี้ยังไม่มี inline preview แต่พร้อมดาวน์โหลดได้ทันทีจากปุ่มด้านบน.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function AssetRow({ asset, isActive, onDownload, onPreview, onRemove }) {
  return (
    <article
      className={`rounded-[2rem] border px-5 py-5 transition-all duration-300 ${
        isActive ? 'border-white/20 bg-[rgba(255,255,255,0.12)]' : 'border-white/10 bg-[rgba(255,255,255,0.06)]'
      }`}
    >
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.42em] text-[#f0c4ca]">{getAssetLabel(asset)}</p>
          <h3 className="mt-3 truncate text-xl font-black text-white sm:text-2xl">{asset.name}</h3>
          <p className="mt-3 text-base text-[#e7ccd0]">
            {asset.sizeLabel} • {asset.mime}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            className="rounded-full bg-slate-100 px-5 py-3 text-sm font-black uppercase tracking-[0.2em] text-slate-900 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-white active:translate-y-0 active:scale-[0.985]"
            onClick={() => onPreview(asset.id)}
            type="button"
          >
            VIEW
          </button>
          <button
            className="rounded-full bg-[#8e1420] px-5 py-3 text-sm font-black uppercase tracking-[0.2em] text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-[#a01927] active:translate-y-0 active:scale-[0.985]"
            onClick={() => onDownload(asset)}
            type="button"
          >
            GET
          </button>
          <button
            className="rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm font-black uppercase tracking-[0.2em] text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-white/10 active:translate-y-0 active:scale-[0.985]"
            onClick={() => onRemove(asset.id)}
            type="button"
          >
            REMOVE
          </button>
        </div>
      </div>
    </article>
  )
}

function HomePage({ onLogout, onNavigate }) {
  const [assets, setAssets] = useState([])
  const [previewId, setPreviewId] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isLibraryReady, setIsLibraryReady] = useState(false)
  const [isPersisting, setIsPersisting] = useState(false)
  const [storageError, setStorageError] = useState('')
  const inputRef = useRef(null)
  const isMountedRef = useRef(false)

  async function refreshAssets(showLoader = false) {
    if (showLoader) {
      setIsLibraryReady(false)
    }

    try {
      const response = await getFileAttachments({
        module: UPLOAD_CONTEXT.module,
        ref_id: UPLOAD_CONTEXT.ref_id,
      })

      if (!isMountedRef.current) {
        return
      }

      const nextAssets = (response.data || []).map(normalizeAssetRecord)

      setAssets(nextAssets)
      setPreviewId((currentPreviewId) => {
        if (nextAssets.some((asset) => asset.id === currentPreviewId)) {
          return currentPreviewId
        }

        return nextAssets[0]?.id ?? null
      })
      setStorageError('')
    } catch (error) {
      if (!isMountedRef.current) {
        return
      }

      setStorageError(getErrorMessage(error, 'ไม่สามารถโหลดไฟล์จาก API ได้'))
    } finally {
      if (isMountedRef.current) {
        setIsLibraryReady(true)
      }
    }
  }

  useEffect(() => {
    isMountedRef.current = true
    refreshAssets(true)

    return () => {
      isMountedRef.current = false
    }
  }, [])

  async function addFiles(fileList) {
    const files = Array.from(fileList ?? [])

    if (!files.length) {
      return
    }

    setIsPersisting(true)
    setStorageError('')

    try {
      const results = await Promise.allSettled(
        files.map((file) => uploadFileAttachment(createUploadPayload(file))),
      )
      const failedUploads = results.filter((result) => result.status === 'rejected')

      await refreshAssets()

      if (failedUploads.length) {
        const firstFailure = failedUploads[0].reason
        const failureMessage =
          firstFailure instanceof Error ? firstFailure.message : 'Unknown upload error'

        if (failedUploads.length === files.length) {
          setStorageError(getErrorMessage(new Error(failureMessage), 'อัปโหลดไฟล์ไม่สำเร็จ'))
        } else {
          setStorageError(
            `อัปโหลดสำเร็จ ${files.length - failedUploads.length}/${files.length} ไฟล์ (${failureMessage})`,
          )
        }
      }
    } catch (error) {
      setStorageError(getErrorMessage(error, 'ไม่สามารถอัปโหลดไฟล์ไปที่ API ได้'))
    } finally {
      setIsPersisting(false)
    }
  }

  function handleSelectFiles(event) {
    addFiles(event.target.files)
    event.target.value = ''
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    addFiles(event.dataTransfer.files)
  }

  async function handleRemoveAsset(assetId) {
    setIsPersisting(true)
    setStorageError('')

    try {
      await deleteFileAttachment(assetId)
      await refreshAssets()
    } catch (error) {
      setStorageError(getErrorMessage(error, 'ไม่สามารถลบไฟล์จาก API ได้'))
    } finally {
      setIsPersisting(false)
    }
  }

  const selectedAsset = assets.find((asset) => asset.id === previewId) ?? assets[0] ?? null
  const totalSize = assets.reduce((sum, asset) => sum + asset.size, 0)
  const videoCount = assets.filter((asset) => asset.kind === 'video').length

  return (
    <Shell
      action={
        <button
          className="rounded-full bg-[#8e1420] px-8 py-4 text-sm font-black uppercase tracking-[0.32em] text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-[#a01927] active:translate-y-0 active:scale-[0.985] sm:px-10 sm:text-base"
          onClick={onLogout}
          type="button"
        >
          LOGOUT
        </button>
      }
      activePath="/home"
      onNavigate={onNavigate}
    >
      <section className="grid w-full gap-10 xl:gap-14 2xl:grid-cols-[1.08fr_0.92fr] 2xl:items-start">
        <div className="flex flex-col gap-8">
          <div className="max-w-5xl">
            <p className="text-sm font-semibold uppercase tracking-[0.62em] text-[#c88a93] sm:text-base">MEDIA VAULT PORTAL</p>

            <h1 className="mt-6 text-[clamp(3.4rem,7vw,7.4rem)] font-black leading-[0.9] tracking-tight text-white">
              อัปโหลดครั้งเดียว
              <br />
              แชร์ให้คนดูหรือดาวน์โหลด
            </h1>

            <p className="mt-7 max-w-4xl text-lg leading-[1.7] text-[#e7ccd0] sm:text-2xl">
              คลังไฟล์นี้ผูกกับ API จริงแล้ว ไฟล์ถูกเก็บใน server และดึงกลับมา preview หรือดาวน์โหลดได้ข้าม session.
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <StatPill label="ASSETS" value={`${assets.length} files`} />
            <StatPill label="VIDEOS" value={`${videoCount} items`} />
            <StatPill label="TOTAL SIZE" value={assets.length ? formatBytes(totalSize) : '0 B'} />
          </div>

          <PreviewStage
            asset={selectedAsset}
            onDownload={downloadAsset}
            onOpenPicker={() => inputRef.current?.click()}
          />
        </div>

        <aside className="w-full rounded-[2.8rem] border border-white/10 bg-[linear-gradient(180deg,rgba(126,18,31,0.32),rgba(12,3,4,0.9))] p-8 shadow-[0_26px_60px_rgba(0,0,0,0.24)] backdrop-blur sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.55em] text-[#f0c4ca] sm:text-base">DROP ZONE</p>
          <h2 className="mt-7 text-5xl font-black tracking-tight text-white sm:text-6xl">Upload & Deliver</h2>
          <p className="mt-7 max-w-2xl text-xl leading-[1.9] text-[#e7ccd0] sm:text-2xl">
            ลากไฟล์มาวาง, เลือกไฟล์เพิ่ม หรือเปิดดูและดาวน์โหลดจากคลังที่ sync กับ API ได้ทันทีในพื้นที่ทำงานนี้.
          </p>

          <div
            className={`mt-9 rounded-[2.2rem] border border-dashed px-7 py-10 text-center transition-all duration-300 ${
              isDragging ? 'border-[#f09ba7]/40 bg-[#8c1621]/20' : 'border-white/15 bg-black/20'
            }`}
            onDragEnter={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={(event) => {
              event.preventDefault()
              setIsDragging(false)
            }}
            onDragOver={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDrop={handleDrop}
          >
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.5em] text-[#f0c4ca]">DRAG & DROP</p>
            <p className="mt-5 text-2xl font-black text-white sm:text-4xl">ลากไฟล์มาวางในพื้นที่นี้</p>
            <p className="mt-4 text-base leading-8 text-[#e7ccd0] sm:text-lg">
              รองรับ video, image, pdf และ zip เพื่อส่งขึ้น API และใช้งาน preview หรือดาวน์โหลดต่อได้.
            </p>

            <button
              className="mt-7 rounded-full bg-slate-100 px-8 py-4 text-lg font-black uppercase tracking-[0.28em] text-slate-900 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-white active:translate-y-0 active:scale-[0.985]"
              onClick={() => inputRef.current?.click()}
              type="button"
            >
              CHOOSE FILES
            </button>

            <input
              accept={ACCEPTED_FILE_TYPES}
              className="hidden"
              multiple
              onChange={handleSelectFiles}
              ref={inputRef}
              type="file"
            />
          </div>

          <div className="mt-8 flex items-center justify-between gap-4">
            <p className="text-sm font-semibold uppercase tracking-[0.42em] text-[#f0c4ca]">LIBRARY</p>
            <p className="text-sm text-[#e7ccd0]">
              {isPersisting ? 'กำลัง sync ไฟล์กับ server...' : `API: ${API_URL}`}
            </p>
          </div>

          {storageError ? (
            <div className="mt-5 rounded-[2rem] border border-rose-200/20 bg-rose-500/10 px-6 py-4 text-base text-white">
              {storageError}
            </div>
          ) : null}

          <div className="mt-5 max-h-[30rem] space-y-4 overflow-y-auto pr-1">
            {!isLibraryReady ? (
              <div className="rounded-[2rem] border border-white/10 bg-white/5 px-6 py-8 text-center">
                <p className="text-[0.75rem] font-semibold uppercase tracking-[0.5em] text-[#f0c4ca]">LOADING LIBRARY</p>
                <p className="mt-4 text-xl font-black text-white">กำลังเรียกไฟล์จาก API</p>
              </div>
            ) : assets.length ? (
              assets.map((asset) => (
                <AssetRow
                  asset={asset}
                  isActive={selectedAsset?.id === asset.id}
                  key={asset.id}
                  onDownload={downloadAsset}
                  onPreview={setPreviewId}
                  onRemove={handleRemoveAsset}
                />
              ))
            ) : (
              <div className="rounded-[2rem] border border-white/10 bg-white/5 px-6 py-8 text-center">
                <p className="text-[0.75rem] font-semibold uppercase tracking-[0.5em] text-[#f0c4ca]">EMPTY LIBRARY</p>
                <p className="mt-4 text-xl font-black text-white">ยังไม่มีไฟล์ในคลัง</p>
                <p className="mt-4 text-base leading-8 text-[#e7ccd0]">
                  เพิ่มไฟล์แรกเพื่อเริ่มสร้างพื้นที่สำหรับเปิดดูตัวอย่างและส่งต่อให้คนอื่นดาวน์โหลดได้จากหน้าจอเดียว.
                </p>
              </div>
            )}
          </div>
        </aside>
      </section>
    </Shell>
  )
}

function LoginPage({ errorMessage, onEdit, onLogin, onNavigate }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    onLogin({ username, password })
  }

  return (
    <Shell
      action={
        <div className="rounded-full border border-white/10 bg-[#8e1420] px-8 py-4 text-sm font-black uppercase tracking-[0.32em] text-white sm:px-10 sm:text-base">
          SECURE ACCESS
        </div>
      }
      activePath="/login"
      onNavigate={onNavigate}
    >
      <section className="grid w-full gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center xl:gap-16">
        <div className="max-w-5xl self-end">
          <p className="text-sm font-semibold uppercase tracking-[0.62em] text-[#c88a93] sm:text-base">PORTAL ACCESS</p>

          <h1 className="mt-6 text-[clamp(3.2rem,6.7vw,7.1rem)] font-black leading-[0.9] tracking-tight text-white">
            เข้าสู่ระบบเพื่อเปิด
            <br />
            media vault
          </h1>

          <p className="mt-7 max-w-4xl text-lg leading-[1.7] text-[#e7ccd0] sm:text-2xl">
            ล็อกอินเพื่อใช้งานหน้าจอ upload ที่เชื่อมต่อกับ API จริงสำหรับเก็บและแชร์ไฟล์.
          </p>
        </div>

        <form
          className="w-full rounded-[2.8rem] border border-white/10 bg-[linear-gradient(180deg,rgba(126,18,31,0.32),rgba(12,3,4,0.9))] p-8 shadow-[0_26px_60px_rgba(0,0,0,0.24)] backdrop-blur sm:p-10"
          onSubmit={handleSubmit}
        >
          <p className="text-sm font-semibold uppercase tracking-[0.55em] text-[#f0c4ca] sm:text-base">ACCOUNT ACCESS</p>
          <h2 className="mt-7 text-5xl font-black tracking-tight text-white sm:text-6xl">Login</h2>
          <p className="mt-7 max-w-2xl text-xl leading-[1.9] text-[#e7ccd0] sm:text-2xl">
            ลงชื่อเข้าใช้เพื่อเปิด media vault สำหรับอัปโหลด, ดูตัวอย่าง และจัดการไฟล์แชร์.
          </p>

          <div className="mt-10 space-y-5">
            <input
              autoComplete="username"
              className="w-full rounded-full border border-white/10 bg-[rgba(0,0,0,0.24)] px-7 py-5 text-xl text-white outline-none placeholder:text-[#d9b1b7]/60 focus:border-[#d06f7b]/40 focus:bg-[rgba(255,255,255,0.06)] sm:text-2xl"
              onChange={(event) => {
                setUsername(event.target.value)
                onEdit()
              }}
              placeholder="username"
              type="text"
              value={username}
            />
            <input
              autoComplete="current-password"
              className="w-full rounded-full border border-white/10 bg-[rgba(0,0,0,0.24)] px-7 py-5 text-xl text-white outline-none placeholder:text-[#d9b1b7]/60 focus:border-[#d06f7b]/40 focus:bg-[rgba(255,255,255,0.06)] sm:text-2xl"
              onChange={(event) => {
                setPassword(event.target.value)
                onEdit()
              }}
              placeholder="password"
              type="password"
              value={password}
            />
          </div>

          {errorMessage ? (
            <div className="mt-5 rounded-[2rem] border border-rose-200/20 bg-rose-500/10 px-6 py-4 text-base text-white sm:text-lg">
              {errorMessage}
            </div>
          ) : null}

          <button
            className="mt-8 w-full rounded-full bg-slate-100 px-7 py-5 text-xl font-black uppercase tracking-[0.28em] text-slate-900 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-white active:translate-y-0 active:scale-[0.985] sm:text-2xl"
            type="submit"
          >
            Open Vault
          </button>
        </form>
      </section>
    </Shell>
  )
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => readSession())
  const [path, setPath] = useState(() => getCurrentPath())
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    function handlePopState() {
      runViewTransition(() => {
        setIsAuthenticated(readSession())
        setPath(getCurrentPath())
      })
    }

    window.addEventListener('popstate', handlePopState)

    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    if (!isAuthenticated && path === '/home') {
      navigateTo('/login', true)
      setPath('/login')
      return
    }

    if (isAuthenticated && path === '/login') {
      navigateTo('/home', true)
      setPath('/home')
      return
    }

    if (window.location.pathname !== path) {
      navigateTo(path, true)
    }
  }, [isAuthenticated, path])

  function handleNavigate(nextPath) {
    if (!nextPath || nextPath === path) {
      return
    }

    if (nextPath === '/home' && !readSession()) {
      runViewTransition(() => {
        navigateTo('/login')
        setPath('/login')
      })
      return
    }

    runViewTransition(() => {
      navigateTo(nextPath)
      setPath(nextPath)
    })
  }

  function handleLogin(credentials) {
    const isValid =
      credentials.username === MOCK_CREDENTIALS.username &&
      credentials.password === MOCK_CREDENTIALS.password

    if (!isValid) {
      setErrorMessage('username หรือ password ไม่ถูกต้อง ลองใช้ 01 / 01')
      return
    }

    runViewTransition(() => {
      localStorage.setItem(STORAGE_KEY, 'authenticated')
      setIsAuthenticated(true)
      setErrorMessage('')
      navigateTo('/home')
      setPath('/home')
    })
  }

  function handleLogout() {
    runViewTransition(() => {
      localStorage.removeItem(STORAGE_KEY)
      setIsAuthenticated(false)
      setErrorMessage('')
      navigateTo('/login')
      setPath('/login')
    })
  }

  if (path === '/home' && isAuthenticated) {
    return <HomePage onLogout={handleLogout} onNavigate={handleNavigate} />
  }

  return (
    <LoginPage
      errorMessage={errorMessage}
      onEdit={() => setErrorMessage('')}
      onLogin={handleLogin}
      onNavigate={handleNavigate}
    />
  )
}

export default App
