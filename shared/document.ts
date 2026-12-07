import * as Y from 'yjs'

export const INITIAL_TEXT = 'План проекта\n'
export const INSERT_A = 'Сделать API\n'
export const INSERT_B = 'Написать тесты\n'

// Every replica receives this exact history. Independent insert(initialText)
// calls would create different CRDT items and duplicate the initial content.
const seed = new Y.Doc()
seed.clientID = 1
seed.getText('plan').insert(0, INITIAL_TEXT)
export const SEED_UPDATE = Y.encodeStateAsUpdate(seed)
seed.destroy()

export function createDocument(): Y.Doc {
  const doc = new Y.Doc()
  Y.applyUpdate(doc, SEED_UPDATE, 'seed')
  return doc
}

// Preserve the unchanged prefix/suffix instead of replacing all Y.Text items.
// Y.Text positions, like textarea selectionStart, use UTF-16 code units.
export function editText(doc: Y.Doc, next: string): void {
  const text = doc.getText('plan')
  const previous = text.toString()
  let prefix = 0
  while (prefix < previous.length && prefix < next.length && previous[prefix] === next[prefix]) prefix++
  let suffix = 0
  while (suffix < previous.length - prefix && suffix < next.length - prefix &&
    previous[previous.length - 1 - suffix] === next[next.length - 1 - suffix]) suffix++
  // Avoid splitting surrogate pairs at edit boundaries.
  if (prefix > 0 && /[\uD800-\uDBFF]/.test(previous[prefix - 1] ?? '')) prefix--
  if (suffix > 0 && /[\uDC00-\uDFFF]/.test(previous[previous.length - suffix] ?? '')) suffix--
  doc.transact(() => {
    const remove = previous.length - prefix - suffix
    if (remove) text.delete(prefix, remove)
    const insert = next.slice(prefix, next.length - suffix)
    if (insert) text.insert(prefix, insert)
  }, 'editor')
}
