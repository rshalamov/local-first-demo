// Each replica owns its own DB. No storage events or shared document store.
export class LocalStore {
  private constructor(private readonly db: IDBDatabase) {}
  static open(name: string): Promise<LocalStore> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(name, 1)
      request.onupgradeneeded = () => request.result.createObjectStore('state')
      request.onsuccess = () => resolve(new LocalStore(request.result))
      request.onerror = () => reject(request.error)
      request.onblocked = () => reject(new Error('IndexedDB open blocked'))
    })
  }

  load(): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('state', 'readonly')
      const request = tx.objectStore('state').get('document')
      tx.oncomplete = () => resolve(request.result)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error ?? new Error('Read aborted'))
    })
  }

  save(value: Uint8Array | string): Promise<void> {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('state', 'readwrite')
      tx.objectStore('state').put(value, 'document')
      // request.onsuccess is NOT a durable transaction completion signal.
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error ?? new Error('Write aborted'))
    })
  }

  close(): void { this.db.close() }
  static remove(name: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.deleteDatabase(name)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
      request.onblocked = () => reject(new Error('Close other tabs before resetting this room'))
    })
  }
}
