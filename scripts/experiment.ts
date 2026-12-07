import assert from 'node:assert/strict'
import * as Y from 'yjs'
import { createDocument, INSERT_A, INSERT_B } from '../shared/document.js'
import { Room } from '../server/sync.js'

const a = createDocument()
const b = createDocument()
a.getText('plan').insert(0, INSERT_A)
b.getText('plan').insert(0, INSERT_B)
const fromA = Y.encodeStateAsUpdate(a)
const fromB = Y.encodeStateAsUpdate(b)
Y.applyUpdate(a, fromB)
Y.applyUpdate(b, fromA)
assert.equal(a.getText('plan').toString(), b.getText('plan').toString())
const before = a.getText('plan').toString()
for (let i = 0; i < 10; i++) Y.applyUpdate(a, fromB)
assert.equal(a.getText('plan').toString(), before)
assert.equal(before.split(INSERT_A).length - 1, 1)
assert.equal(before.split(INSERT_B).length - 1, 1)
const baseline = new Room('overwrite')
baseline.receive({ type: 'snapshot', text: INSERT_A + 'План проекта\n' })
baseline.receive({ type: 'snapshot', text: INSERT_B + 'План проекта\n' })
assert.ok(!baseline.text.includes(INSERT_A.trim()))
console.log(JSON.stringify({ experiment: 'common seed + parallel insert + delivery + replay x10',
  converged: true, duplicateDeliveryChangedText: false, crdtResult: before, overwriteResult: baseline.text }, null, 2))
a.destroy(); b.destroy(); baseline.doc.destroy()
