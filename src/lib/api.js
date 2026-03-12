const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '')

export const UPLOAD_URL = (import.meta.env.VITE_UPLOAD_URL || `${API_URL}/uploads`).replace(/\/+$/, '')
export const APP_NAME = import.meta.env.VITE_APP_NAME || 'Japanst System'

export function resolveApiUrl(path = '') {
  if (!path) {
    return API_URL
  }

  if (/^https?:\/\//i.test(path)) {
    return path
  }

  return `${API_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export function resolveUploadUrl(path = '') {
  if (!path) {
    return UPLOAD_URL
  }

  if (/^https?:\/\//i.test(path)) {
    return path
  }

  if (path.startsWith('/uploads/')) {
    return `${API_URL}${path}`
  }

  return `${UPLOAD_URL}/${path.replace(/^\/+/, '')}`
}

export default API_URL
