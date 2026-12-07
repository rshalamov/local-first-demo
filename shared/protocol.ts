export type Mode = 'crdt' | 'overwrite'
export type ReplicaId = 'A' | 'B'
export type WireMessage =
  | { type: 'update'; data: number[] }
  | { type: 'snapshot'; text: string }
  | { type: 'state'; text: string; revision: number; vector: string; bytes: number }
  | { type: 'ack'; sequence: number }
  | { type: 'replay' }
  | { type: 'error'; message: string }

export const MAX_TEXT = 20_000
export const MAX_UPDATE = 1_000_000

export function parseMessage(raw: string): WireMessage | null {
  try {
    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== 'object' || !('type' in value)) return null
    if (value.type === 'replay') return { type: 'replay' }
    if (value.type === 'update' && 'data' in value && Array.isArray(value.data) &&
      value.data.length <= MAX_UPDATE && value.data.every(n => Number.isInteger(n) && n >= 0 && n <= 255)) {
      return { type: 'update', data: value.data as number[] }
    }
    if (value.type === 'snapshot' && 'text' in value && typeof value.text === 'string' && value.text.length <= MAX_TEXT) {
      return { type: 'snapshot', text: value.text }
    }
    if (value.type === 'ack' && 'sequence' in value && typeof value.sequence === 'number') return { type: 'ack', sequence: value.sequence }
    if (value.type === 'error' && 'message' in value && typeof value.message === 'string') return { type: 'error', message: value.message }
    if (value.type === 'state' && 'text' in value && typeof value.text === 'string' &&
      'revision' in value && typeof value.revision === 'number' && 'vector' in value && typeof value.vector === 'string' &&
      'bytes' in value && typeof value.bytes === 'number') {
      return { type: 'state', text: value.text, revision: value.revision, vector: value.vector, bytes: value.bytes }
    }
    return null
  } catch { return null }
}
