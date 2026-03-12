import API_URL from './api'

async function parseResponse(response) {
  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(payload?.message || `Request failed with status ${response.status}`)
  }

  return payload
}

function buildUrl(path, query = {}) {
  const url = new URL(`${API_URL}${path}`)

  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return
    }

    url.searchParams.set(key, value)
  })

  return url.toString()
}

export async function getFileAttachments(filters = {}) {
  const response = await fetch(buildUrl('/file-attachments', filters))
  return parseResponse(response)
}

export async function getFileAttachment(id) {
  const response = await fetch(buildUrl(`/file-attachments/${id}`))
  return parseResponse(response)
}

export async function createFileAttachment(data) {
  const response = await fetch(buildUrl('/file-attachments'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  return parseResponse(response)
}

export async function updateFileAttachment(id, data) {
  const response = await fetch(buildUrl(`/file-attachments/${id}`), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  return parseResponse(response)
}

export async function deleteFileAttachment(id) {
  const response = await fetch(buildUrl(`/file-attachments/${id}`), {
    method: 'DELETE',
  })

  return parseResponse(response)
}

export async function uploadFileAttachment(formData, endpoint = '/upload') {
  const response = await fetch(buildUrl(endpoint), {
    method: 'POST',
    body: formData,
  })

  return parseResponse(response)
}
