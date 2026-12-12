// Snapshot audio lives in its own IndexedDB database, apart from Full mode
// attachments, so Snapshot data never mixes with the rest of Anchor.
const DATABASE_NAME = 'anchor-snapshot-media-v1'
const DATABASE_VERSION = 1
const STORE_NAME = 'media'

interface MediaRecord {
  id: string
  blob: Blob
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('Local file storage is unavailable in this browser.'))
  }
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Local file storage could not be opened.'))
  })
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest | void, failure: string): Promise<T | undefined> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode)
    const request = work(transaction.objectStore(STORE_NAME))
    transaction.oncomplete = () => {
      database.close()
      resolve(request ? (request.result as T) : undefined)
    }
    const fail = () => {
      database.close()
      reject(transaction.error ?? new Error(failure))
    }
    transaction.onerror = fail
    transaction.onabort = fail
  })
}

export async function saveSnapshotMedia(id: string, blob: Blob): Promise<void> {
  await run<void>('readwrite', (store) => store.put({ id, blob } satisfies MediaRecord), 'The recording could not be saved on this device.')
}

export async function readSnapshotMedia(id: string): Promise<Blob | undefined> {
  const record = await run<MediaRecord | undefined>('readonly', (store) => store.get(id), 'The recording could not be opened.')
  return record?.blob
}

export async function removeSnapshotMedia(ids: string[]): Promise<void> {
  if (ids.length === 0) return
  await run<void>('readwrite', (store) => {
    for (const id of ids) store.delete(id)
  }, 'The recording could not be removed from this device.')
}

export async function clearSnapshotMedia(): Promise<void> {
  await run<void>('readwrite', (store) => store.clear(), 'Snapshot recordings could not be cleared.')
}
