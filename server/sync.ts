import * as Y from 'yjs'
import { WebSocket, WebSocketServer } from 'ws'
import { createDocument, INITIAL_TEXT } from '../shared/document.js'
import { parseMessage, type Mode, type WireMessage } from '../shared/protocol.js'

export class Room {
  readonly doc = createDocument()
  text = INITIAL_TEXT
  revision = 0
  lastUpdate: number[] | undefined
  readonly clients = new Set<WebSocket>()

  constructor(readonly mode: Mode) {}

  state(): WireMessage {
    return { type: 'state', text: this.mode === 'crdt' ? this.doc.getText('plan').toString() : this.text,
      revision: this.revision, vector: this.mode === 'crdt' ? JSON.stringify(Y.decodeStateVector(Y.encodeStateVector(this.doc)), (_k, v: unknown) => v instanceof Map ? Object.fromEntries(v) : v) : '—',
      bytes: this.mode === 'crdt' ? Y.encodeStateAsUpdate(this.doc).length : Buffer.byteLength(this.text) }
  }

  receive(message: WireMessage): WireMessage[] {
    if (this.mode === 'crdt' && message.type === 'update') {
      Y.applyUpdate(this.doc, Uint8Array.from(message.data), 'network')
      this.lastUpdate = message.data
      this.revision++
      return [message, this.state()]
    }
    if (this.mode === 'overwrite' && message.type === 'snapshot') {
      this.text = message.text
      this.revision++
      return [message, this.state()]
    }
    if (this.mode === 'crdt' && message.type === 'replay' && this.lastUpdate) {
      // Three copies of the SAME wire payload; no new user transaction.
      return [1, 2, 3].map(() => ({ type: 'update', data: this.lastUpdate! }))
    }
    return []
  }
}

export class SyncServer {
  private server: WebSocketServer | undefined
  private readonly rooms = new Map<string, Room>()
  get online(): boolean { return this.server !== undefined }

  constructor(readonly port = 1234) {}

  async start(): Promise<void> {
    if (this.server) return
    const server = new WebSocketServer({ host: '127.0.0.1', port: this.port, maxPayload: 4_000_000 })
    await new Promise<void>((resolve, reject) => {
      server.once('listening', resolve)
      server.once('error', reject)
    })
    this.server = server
    server.on('connection', (socket, request) => {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1')
      const mode = url.searchParams.get('mode')
      const roomName = url.searchParams.get('room') ?? ''
      const origin = request.headers.origin
      if ((origin && !['http://127.0.0.1:4173', 'http://127.0.0.1:5173'].includes(origin)) ||
        (mode !== 'crdt' && mode !== 'overwrite') || !/^[a-zA-Z0-9-]{1,80}$/.test(roomName)) {
        socket.close(1008, 'Invalid room, mode or origin')
        return
      }
      const key = `${mode}:${roomName}`
      let room = this.rooms.get(key)
      if (!room) {
        if (this.rooms.size >= 300) { socket.close(1013, 'Restart server to clear lab rooms'); return }
        room = new Room(mode)
        this.rooms.set(key, room)
      }
      const activeRoom = room
      let exchanged = false
      activeRoom.clients.add(socket)
      socket.on('error', error => console.error('WebSocket client:', error.message))
      socket.on('close', () => activeRoom.clients.delete(socket))
      // Client sends its locally restored state first. In overwrite mode an
      // incoming initial snapshot must not erase a pending offline edit.
      socket.on('message', data => {
        const message = parseMessage(data.toString())
        if (!message) { socket.send(JSON.stringify({ type: 'error', message: 'Invalid message' })); return }
        try {
          const replies = activeRoom.receive(message)
          if (mode === 'crdt' && message.type === 'update' && !exchanged) {
            // Full state on join/reconnect recovers updates missed during outage.
            socket.send(JSON.stringify({ type: 'update', data: Array.from(Y.encodeStateAsUpdate(activeRoom.doc)) }))
            exchanged = true
          }
          for (const reply of replies) {
            for (const peer of activeRoom.clients) {
              if (peer.readyState === WebSocket.OPEN) peer.send(JSON.stringify(reply))
            }
          }
          socket.send(JSON.stringify({ type: 'ack', sequence: activeRoom.revision }))
        } catch { socket.send(JSON.stringify({ type: 'error', message: 'Cannot apply update' })) }
      })
    })
  }

  async stop(clear = false): Promise<void> {
    const server = this.server
    this.server = undefined
    if (server) {
      for (const socket of server.clients) socket.terminate()
      await new Promise<void>(resolve => server.close(() => resolve()))
    }
    if (clear) {
      for (const room of this.rooms.values()) room.doc.destroy()
      this.rooms.clear()
    }
  }
}
