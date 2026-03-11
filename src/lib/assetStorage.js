const DB_NAME = 'japanst-media-library'
const DB_VERSION = 1
const STORE_NAME = 'assets'

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION)

    request.onerror = () => {
      reject(request.error ?? new Error('Failed to open IndexedDB'))
    }

    request.onupgradeneeded = () => {
      const database = request.result

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: 'id' })
        store.createIndex('createdAt', 'createdAt')
      }
    }

    request.onsuccess = () => {
      resolve(request.result)
    }
  })
}

function runTransaction(mode, executor) {
  return openDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, mode)
        const store = transaction.objectStore(STORE_NAME)
        let result

        transaction.onerror = () => {
          reject(transaction.error ?? new Error('IndexedDB transaction failed'))
        }

        transaction.oncomplete = () => {
          resolve(result)
        }

        executor(
          store,
          (value) => {
            result = value
          },
          reject,
        )
      }),
  )
}

function createStoredRecord(file, index) {
  return {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${index}-${file.name}`,
    kind:
      file.type.startsWith('video/')
        ? 'video'
        : file.type.startsWith('image/')
          ? 'image'
          : file.type === 'application/pdf'
            ? 'pdf'
            : 'file',
    mime: file.type || 'application/octet-stream',
    name: file.name,
    size: file.size,
    createdAt: Date.now() + index,
    blob: file,
  }
}

export function loadStoredAssets() {
  return runTransaction('readonly', (store, resolve, reject) => {
    const request = store.getAll()

    request.onerror = () => {
      reject(request.error ?? new Error('Failed to load stored assets'))
    }

    request.onsuccess = () => {
      const records = [...request.result].sort((left, right) => right.createdAt - left.createdAt)
      resolve(records)
    }
  })
}

export function saveStoredFiles(files) {
  const records = files.map((file, index) => createStoredRecord(file, index))

  return runTransaction('readwrite', (store, setResult) => {
    records.forEach((record) => {
      store.put(record)
    })

    setResult(records)
  })
}

export function deleteStoredAsset(assetId) {
  return runTransaction('readwrite', (store) => {
    store.delete(assetId)
  })
}
