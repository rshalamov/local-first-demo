import { describe, expect, it } from 'vitest'
import * as Y from 'yjs'
import { createDocument, editText, INITIAL_TEXT, INSERT_A, INSERT_B } from '../../shared/document'
import { Room } from '../../server/sync'
import { parseMessage } from '../../shared/protocol'

describe('shared history and actual Yjs semantics', () => {
  it('merges the same seed without duplicating initial content', () => {
    const a = createDocument(), b = createDocument()
    Y.applyUpdate(a, Y.encodeStateAsUpdate(b))
    expect(a.getText('plan').toString()).toBe(INITIAL_TEXT)
    expect(a.clientID).not.toBe(b.clientID)
    a.destroy(); b.destroy()
  })
  it.each([false, true])('concurrent insertions survive reversed delivery=%s and duplicate delivery', reverse => {
    const a = createDocument(), b = createDocument(), target = createDocument()
    a.getText('plan').insert(0, INSERT_A)
    b.getText('plan').insert(0, INSERT_B)
    const updates = [Y.encodeStateAsUpdate(a), Y.encodeStateAsUpdate(b)]
    if (reverse) updates.reverse()
    for (const update of updates) for (let i = 0; i < 4; i++) Y.applyUpdate(target, update)
    Y.applyUpdate(a, Y.encodeStateAsUpdate(target))
    Y.applyUpdate(b, Y.encodeStateAsUpdate(target))
    expect(a.getText('plan').toString()).toBe(b.getText('plan').toString())
    expect(target.getText('plan').toString().split('\n').sort()).toEqual(['', 'Написать тесты', 'План проекта', 'Сделать API'])
    for (const doc of [a, b, target]) doc.destroy()
  })
  it('buffers an update delivered before its dependency', () => {
    const a = createDocument(), b = createDocument()
    const updates: Uint8Array[] = []
    a.on('update', update => updates.push(update))
    a.getText('plan').insert(0, 'X')
    a.getText('plan').insert(1, 'Y')
    Y.applyUpdate(b, updates[1]!)
    Y.applyUpdate(b, updates[0]!)
    expect(b.getText('plan').toString()).toBe('XY' + INITIAL_TEXT)
    a.destroy(); b.destroy()
  })
  it('combines a deletion and independent insertion', () => {
    const a = createDocument(), b = createDocument()
    a.getText('plan').delete(0, 5)
    b.getText('plan').insert(b.getText('plan').length, INSERT_B)
    const update = Y.encodeStateAsUpdate(a)
    Y.applyUpdate(a, Y.encodeStateAsUpdate(b))
    Y.applyUpdate(b, update)
    expect(a.getText('plan').toString()).toBe('проекта\n' + INSERT_B)
    expect(b.getText('plan').toString()).toBe(a.getText('plan').toString())
    a.destroy(); b.destroy()
  })
  it.each(['', 'Другой документ', 'План нового проекта\n', 'План проекта\nДобавление', '😀 План 🚀', '😁 План 🚀'])('editor accepts deletion/replacement/Unicode: %s', value => {
    const doc = createDocument()
    editText(doc, '😀 План 🚀')
    editText(doc, value)
    expect(doc.getText('plan').toString()).toBe(value)
    doc.destroy()
  })
  it('no-op edit generates no update', () => {
    const doc = createDocument()
    let updates = 0
    doc.on('update', () => updates++)
    editText(doc, INITIAL_TEXT)
    expect(updates).toBe(0)
    doc.destroy()
  })
  it('equal state vectors alone do not prove equal deletion sets', () => {
    const a = createDocument(), b = createDocument()
    a.getText('plan').delete(0, 5)
    expect(Y.encodeStateVector(a)).toEqual(Y.encodeStateVector(b))
    expect(a.getText('plan').toString()).not.toBe(b.getText('plan').toString())
    Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
    expect(a.getText('plan').toString()).toBe(b.getText('plan').toString())
    a.destroy(); b.destroy()
  })
})
describe('server-arrival whole-document replacement', () => {
  it.each([false, true])('last received snapshot replaces the whole text, reverse=%s', reverse => {
    const room = new Room('overwrite')
    const snapshots = [INSERT_A + INITIAL_TEXT, INSERT_B + INITIAL_TEXT]
    if (reverse) snapshots.reverse()
    for (const text of snapshots) room.receive({ type: 'snapshot', text })
    expect(room.text).toBe(snapshots[1])
    expect(room.revision).toBe(2)
    room.doc.destroy()
  })
  it('replays the exact same CRDT payload three times', () => {
    const room = new Room('crdt'), doc = createDocument()
    doc.getText('plan').insert(0, INSERT_A)
    const data = Array.from(Y.encodeStateAsUpdate(doc))
    room.receive({ type: 'update', data })
    expect(room.receive({ type: 'replay' })).toEqual(Array(3).fill({ type: 'update', data }))
    room.doc.destroy(); doc.destroy()
  })
})
describe('wire validation', () => {
  it.each(['{', '{}', 'null', '{"type":"update","data":[999]}', '{"type":"snapshot","text":4}', '{"type":"unknown"}'])('rejects malformed message %s', value => {
    expect(parseMessage(value)).toBeNull()
  })
  it('accepts a binary update envelope', () => {
    expect(parseMessage('{"type":"update","data":[0,128,255]}')).toEqual({ type: 'update', data: [0, 128, 255] })
  })
})
