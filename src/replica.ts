import * as Y from 'yjs'
import { createDocument, editText, INITIAL_TEXT } from '../shared/document'
import { MAX_TEXT, parseMessage, type Mode, type ReplicaId, type WireMessage } from '../shared/protocol'
import { LocalStore } from './storage'

export type Log = (actor: string, message: string, kind?: 'info' | 'send' | 'receive' | 'warn') => void
export class Replica {
  readonly doc = createDocument()
  readonly database: string
  private store: LocalStore | undefined
  private socket: WebSocket | undefined
  private retry: ReturnType<typeof setTimeout> | undefined
  private wanted = false
  private destroyed = false
  private writeVersion = 0
  private writes = new Set<Promise<void>>()
  private plainText = INITIAL_TEXT
  ready = false
  network: 'offline' | 'connecting' | 'connected' | 'synced' = 'offline'
  storage: 'loading' | 'saving' | 'saved' | 'error' = 'loading'
  sent = 0
  received = 0
  acknowledgements = 0
  lastServer: Extract<WireMessage, { type: 'state' }> | undefined

  constructor(readonly id: ReplicaId, readonly room: string, readonly mode: Mode,
    private readonly log: Log, private readonly changed: () => void) {
    this.database = `localfirst-v1-${room}-${mode}-${id}`
  }

  get text(): string { return this.mode === 'crdt' ? this.doc.getText('plan').toString() : this.plainText }
  get bytes(): number { return this.mode === 'crdt' ? Y.encodeStateAsUpdate(this.doc).length : new TextEncoder().encode(this.text).length }
  get vector(): string { return this.mode === 'crdt' ? JSON.stringify(Object.fromEntries(Y.decodeStateVector(Y.encodeStateVector(this.doc)))) : 'не используется' }

  async initialize(): Promise<void> {
    try {
      this.store = await LocalStore.open(this.database)
      const saved = await this.store.load()
      if (this.mode === 'crdt' && saved instanceof Uint8Array) Y.applyUpdate(this.doc, saved, 'restore')
      if (this.mode === 'overwrite' && typeof saved === 'string') this.plainText = saved
      this.log(this.id, saved === undefined ? 'Создана локальная копия общего документа' : 'Документ восстановлен из IndexedDB')
    } catch (error) {
      this.store?.close()
      this.store = undefined
      this.storage = 'error'
      this.log(this.id, `IndexedDB недоступна: ${String(error)}. Доступно редактирование в памяти.`, 'warn')
    }
    // Network and memory editing remain functional even if persistence fails.
    this.doc.on('update', (update: Uint8Array, origin: unknown) => {
      if (this.mode !== 'crdt') return
      this.persist()
      if (origin !== 'network') {
        this.log(this.id, `Локальная транзакция · ${update.length} B`, 'info')
        this.send({ type: 'update', data: Array.from(update) })
      }
      this.changed()
    })
    this.ready = true
    if (this.store) { this.persist(); await this.waitForWrites() }
    this.changed()
  }

  private persist(): void {
    if (!this.store) { this.storage = 'error'; this.changed(); return }
    const version = ++this.writeVersion
    this.storage = 'saving'
    this.changed()
    const value = this.mode === 'crdt' ? Y.encodeStateAsUpdate(this.doc) : this.text
    const write = this.store.save(value).then(() => {
      if (version === this.writeVersion) this.storage = 'saved'
    }).catch(error => {
      if (version === this.writeVersion) this.storage = 'error'
      this.log(this.id, `Ошибка записи IndexedDB: ${String(error)}`, 'warn')
    }).finally(() => { this.writes.delete(write); this.changed() })
    this.writes.add(write)
  }

  // Settling the queue does not mean the latest write committed.
  async waitForWrites(): Promise<void> {
    while (this.writes.size > 0) await Promise.all(this.writes)
  }

  edit(next: string): void {
    if (!this.ready || next.length > MAX_TEXT) return
    if (this.mode === 'crdt') editText(this.doc, next)
    else {
      this.plainText = next
      this.persist()
      this.log(this.id, 'Локальная правка · снимок всего документа')
      this.send({ type: 'snapshot', text: next })
      this.changed()
    }
  }

  insert(value: string): void { this.edit(value + this.text) }

  private send(message: WireMessage): void {
    if (this.socket?.readyState !== WebSocket.OPEN) return
    this.socket.send(JSON.stringify(message))
    this.sent++
    this.log(this.id, `→ ${message.type}${message.type === 'update' ? ` · ${message.data.length} B` : ''}`, 'send')
    this.changed()
  }

  connect(): void {
    if (this.destroyed || !this.ready) return
    this.wanted = true
    if (this.socket && this.socket.readyState < WebSocket.CLOSING) return
    clearTimeout(this.retry)
    this.network = 'connecting'
    const socket = new WebSocket(`ws://127.0.0.1:1234/?room=${this.room}&mode=${this.mode}`)
    this.socket = socket
    socket.onopen = () => {
      if (this.socket !== socket) return
      this.network = 'connected'
      this.log(this.id, 'WebSocket подключён; отправка локального состояния')
      this.send(this.mode === 'crdt' ? { type: 'update', data: Array.from(Y.encodeStateAsUpdate(this.doc)) } : { type: 'snapshot', text: this.text })
    }
    socket.onmessage = event => {
      if (this.socket !== socket || typeof event.data !== 'string') return
      const message = parseMessage(event.data)
      if (!message) { this.log(this.id, 'Некорректное сообщение сервера', 'warn'); return }
      this.received++
      this.log(this.id, `← ${message.type}${message.type === 'update' ? ` · ${message.data.length} B` : ''}`, 'receive')
      if (message.type === 'update' && this.mode === 'crdt') {
        try { Y.applyUpdate(this.doc, Uint8Array.from(message.data), 'network') }
        catch { this.log(this.id, 'Повреждённое CRDT-обновление отклонено', 'warn') }
      }
      if (message.type === 'snapshot' && this.mode === 'overwrite') {
        this.plainText = message.text
        this.persist()
      }
      if (message.type === 'ack') { this.acknowledgements++; this.network = 'synced' }
      if (message.type === 'state') this.lastServer = message
      if (message.type === 'error') this.log(this.id, message.message, 'warn')
      this.changed()
    }
    socket.onerror = () => { /* onclose drives retry; editor stays usable */ }
    socket.onclose = () => {
      if (this.socket !== socket) return
      this.socket = undefined
      this.network = 'offline'
      this.log(this.id, this.wanted ? 'Сервер недоступен · повтор через 1 с' : 'WebSocket отключён', 'warn')
      this.changed()
      if (this.wanted && !this.destroyed) this.retry = setTimeout(() => this.connect(), 1000)
    }
    this.changed()
  }

  disconnect(): void {
    this.wanted = false
    clearTimeout(this.retry)
    const socket = this.socket
    this.socket = undefined
    socket?.close()
    this.network = 'offline'
    this.log(this.id, 'Подключение отключено пользователем')
    this.changed()
  }

  replay(): void { if (this.mode === 'crdt') this.send({ type: 'replay' }) }
  async destroy(): Promise<void> {
    this.destroyed = true
    this.disconnect()
    await this.waitForWrites()
    this.store?.close()
    this.doc.destroy()
  }
}
