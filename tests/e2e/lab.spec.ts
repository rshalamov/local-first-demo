import { test, expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { connect } from 'node:net'
import * as Y from 'yjs'
import { INITIAL_TEXT, INSERT_A, INSERT_B } from '../../shared/document'

const editor = (page: Page, id: 'A' | 'B') => page.locator(`#editor-${id}`)
const panel = (page: Page, id: 'A' | 'B') => page.locator(`#replica-${id}`)
const browserEvidence = new WeakMap<Page, { errors: string[]; external: string[] }>()
const saved = async (page: Page) => {
  for (const id of ['A', 'B'] as const) await expect(panel(page, id).locator('[data-storage]')).toHaveText('✓ В IndexedDB')
}
const synced = async (page: Page) => {
  for (const id of ['A', 'B'] as const) await expect(panel(page, id).locator('[data-network]')).toHaveText('Подключена · обмен выполнен')
}

test.beforeEach(async ({ page, request }) => {
  await request.post('/api/sync', { data: { online: true } })
  await page.addInitScript(() => {
    // Any accidental use of the inherited provider's hidden transport fails.
    window.BroadcastChannel = class { constructor() { throw new Error('BroadcastChannel forbidden in lab') } } as unknown as typeof BroadcastChannel
  })
  const errors: string[] = []
  const external: string[] = []
  browserEvidence.set(page, { errors, external })
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => { if (!request.url().startsWith('http://127.0.0.1:4173/')) external.push(request.url()) })
  await page.goto(`/?room=e2e-${randomUUID().slice(0, 12)}`)
  await saved(page)
  // Assert at test end through the fixture, including errors raised later.
  test.info().annotations.push({ type: 'browser-check', description: 'No external HTTP requests; BroadcastChannel throws' })
})

test.afterEach(async ({ page }) => {
  const evidence = browserEvidence.get(page)!
  expect(evidence.errors).toEqual([])
  expect(evidence.external).toEqual([])
})

test('01: genuine CRDT comparison preserves both concurrent inserts and common seed', async ({ page }) => {
  await page.locator('#scenario-merge').click()
  await expect(page.locator('#notice')).toContainText('обе вставки есть в каждой реплике')
  await synced(page)
  const a = await editor(page, 'A').inputValue()
  expect(a).toBe(await editor(page, 'B').inputValue())
  expect(a.split('\n').sort()).toEqual(['', INSERT_A.trim(), INSERT_B.trim(), INITIAL_TEXT.trim()].sort())
  await saved(page)
})

test('02: server-arrival whole-document replacement loses A after B arrives', async ({ page }) => {
  await page.locator('#mode-overwrite').click()
  await expect(page.locator('#mode-overwrite')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#scenario-merge')).toBeEnabled()
  await page.locator('#scenario-merge').click()
  await expect(page.locator('#notice')).toContainText('Вставка A «Сделать API» потеряна')
  await expect(editor(page, 'A')).toHaveValue(INSERT_B + INITIAL_TEXT)
  await expect(editor(page, 'B')).toHaveValue(INSERT_B + INITIAL_TEXT)
})

test('03: offline replicas cannot synchronize through shared storage or BroadcastChannel', async ({ page }) => {
  await panel(page, 'A').locator('[data-insert]').click()
  await expect(editor(page, 'A')).toHaveValue(INSERT_A + INITIAL_TEXT)
  await expect(editor(page, 'B')).toHaveValue(INITIAL_TEXT)
  await page.waitForTimeout(1200)
  await expect(editor(page, 'B')).toHaveValue(INITIAL_TEXT)
  for (const id of ['A', 'B'] as const) await expect(panel(page, id).locator('[data-traffic]')).toHaveText('↑ 0  ↓ 0')
  const databases = await page.evaluate(async () => (await indexedDB.databases()).map(db => db.name))
  expect(databases.some(name => name?.endsWith('-crdt-A'))).toBe(true)
  expect(databases.some(name => name?.endsWith('-crdt-B'))).toBe(true)
})

test('04–06: actual listener outage, offline editing, IndexedDB restore and reconnect', async ({ page, request }) => {
  await page.locator('#scenario-offline').click()
  await expect(page.locator('#notice')).toContainText('WebSocket listener остановлен, HTTP-сервер доступен')
  const control = await request.get('/api/sync')
  expect(control.ok()).toBe(true)
  expect(await control.json()).toEqual({ online: false })
  const accepting = await new Promise<boolean>(resolve => {
    const socket = connect({ port: 1234, host: '127.0.0.1' })
    socket.once('connect', () => { socket.destroy(); resolve(true) })
    socket.once('error', () => resolve(false))
  })
  expect(accepting).toBe(false)
  await expect(editor(page, 'A')).toHaveValue(INSERT_A + INITIAL_TEXT)
  await expect(editor(page, 'B')).toHaveValue(INSERT_B + INITIAL_TEXT)
  await editor(page, 'A').fill(INSERT_A + INITIAL_TEXT + 'Дополнение офлайн\n')
  await saved(page)
  const a = await editor(page, 'A').inputValue(), b = await editor(page, 'B').inputValue()
  await page.reload()
  await saved(page)
  await expect(editor(page, 'A')).toHaveValue(a)
  await expect(editor(page, 'B')).toHaveValue(b)
  for (const id of ['A', 'B'] as const) await expect(panel(page, id).locator('[data-traffic]')).toHaveText('↑ 0  ↓ 0')
  await page.locator('#server-toggle').click()
  await expect(page.locator('#server-status')).toContainText('Работает')
  for (const id of ['A', 'B'] as const) await panel(page, id).locator('[data-connect]').click()
  await synced(page)
  await expect(editor(page, 'A')).toHaveValue(await editor(page, 'B').inputValue())
  for (const word of ['Сделать API', 'Написать тесты', 'Дополнение офлайн']) expect(await editor(page, 'A').inputValue()).toContain(word)
  expect((await request.get('/api/sync')).ok()).toBe(true)
})

test('07: same wire update delivered three times to each replica is idempotent', async ({ page }) => {
  const frames: string[] = []
  page.on('websocket', socket => socket.on('framereceived', frame => {
    if (typeof frame.payload === 'string') frames.push(frame.payload)
  }))
  await page.locator('#scenario-merge').click()
  await expect(page.locator('#notice')).toContainText('обе вставки есть в каждой реплике')
  const before = await editor(page, 'A').inputValue()
  frames.length = 0
  await page.locator('#scenario-replay').click()
  await expect(page.locator('#notice')).toContainText('Идемпотентность проверена')
  const updates = frames.filter(frame => JSON.parse(frame).type === 'update')
  expect(updates).toHaveLength(6)
  expect(new Set(updates).size).toBe(1)
  await expect(editor(page, 'A')).toHaveValue(before)
  await expect(editor(page, 'B')).toHaveValue(before)
})

test('08: editable text supports replacements, deletion, Unicode and live exchange', async ({ page }) => {
  for (const id of ['A', 'B'] as const) await panel(page, id).locator('[data-connect]').click()
  await synced(page)
  await editor(page, 'A').fill('Доклад 😀\nCRDT работает')
  await expect(editor(page, 'B')).toHaveValue('Доклад 😀\nCRDT работает')
  await editor(page, 'B').fill('Доклад 😁')
  await expect(editor(page, 'A')).toHaveValue('Доклад 😁')
  await editor(page, 'A').fill('')
  await expect(editor(page, 'B')).toHaveValue('')
  await saved(page)
  await page.reload()
  await saved(page)
  await expect(editor(page, 'A')).toHaveValue('')
  await expect(editor(page, 'B')).toHaveValue('')
})

test('09: reset clears local mode databases and isolates server history', async ({ page }) => {
  await page.locator('#scenario-merge').click()
  await expect(page.locator('#notice')).toContainText('обе вставки есть в каждой реплике')
  const old = new URL(page.url()).searchParams.get('room')!
  await page.locator('#reset').click()
  await expect(page.locator('#notice')).toContainText('Эксперимент сброшен')
  for (const id of ['A', 'B'] as const) await expect(editor(page, id)).toHaveValue(INITIAL_TEXT)
  expect(new URL(page.url()).searchParams.get('room')).not.toBe(old)
  const databases = await page.evaluate(async () => (await indexedDB.databases()).map(db => db.name))
  expect(databases.some(name => name?.includes(old))).toBe(false)
  for (const id of ['A', 'B'] as const) await panel(page, id).locator('[data-connect]').click()
  await synced(page)
  for (const id of ['A', 'B'] as const) await expect(editor(page, id)).toHaveValue(INITIAL_TEXT)
})

test('10: service worker reloads cached shell while all browser networking is unavailable', async ({ page, context }) => {
  await expect(page.locator('#shell-status')).toHaveText('✓ Оболочка доступна офлайн')
  await editor(page, 'A').fill('Без HTTP и WebSocket\n')
  await saved(page)
  await context.setOffline(true)
  await page.reload()
  await saved(page)
  await expect(editor(page, 'A')).toHaveValue('Без HTTP и WebSocket\n')
  await expect(editor(page, 'B')).toHaveValue(INITIAL_TEXT)
  await editor(page, 'B').fill('Даже без сети можно писать')
  await saved(page)
  await expect(page.locator('#server-status')).toHaveText('HTTP-сервер недоступен')
  await context.setOffline(false)
})

test('11: reconnect retries automatically after live listener restoration', async ({ page, request }) => {
  for (const id of ['A', 'B'] as const) await panel(page, id).locator('[data-connect]').click()
  await synced(page)
  await request.post('/api/sync', { data: { online: false } })
  await expect(panel(page, 'A').locator('[data-network]')).not.toContainText('обмен выполнен')
  await editor(page, 'A').fill('Изменение при аварии')
  await saved(page)
  await request.post('/api/sync', { data: { online: true } })
  await synced(page)
  await expect(editor(page, 'B')).toHaveValue('Изменение при аварии')
})

test('12: small-screen layout has no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(editor(page, 'A')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('13: storage failure is visible while memory editing and WebSocket exchange remain usable', async ({ page }) => {
  await page.addInitScript(() => {
    indexedDB.open = () => { throw new DOMException('Injected storage denial', 'SecurityError') }
  })
  await page.reload()
  for (const id of ['A', 'B'] as const) {
    await expect(panel(page, id).locator('[data-storage]')).toHaveText('Ошибка IndexedDB')
    await expect(editor(page, id)).toBeEnabled()
    await panel(page, id).locator('[data-connect]').click()
  }
  await synced(page)
  await editor(page, 'A').fill('Работа в памяти без обещания сохранения')
  await expect(editor(page, 'B')).toHaveValue('Работа в памяти без обещания сохранения')
  await expect(panel(page, 'A').locator('[data-storage]')).toHaveText('Ошибка IndexedDB')
})

for (const duplicate of [INITIAL_TEXT, INSERT_A]) {
  test(`14: CRDT comparison reports FAIL when ${duplicate.trim()} appears twice`, async ({ page }) => {
    const extraDoc = new Y.Doc()
    extraDoc.getText('plan').insert(0, duplicate)
    const extraUpdate = Y.encodeStateAsUpdate(extraDoc)
    extraDoc.destroy()
    let injected = false
    await page.routeWebSocket('ws://127.0.0.1:1234/**', socket => {
      const peer = socket.connectToServer()
      socket.onMessage(message => {
        const update = JSON.parse(String(message))
        if (injected || update.type !== 'update') { peer.send(message); return }
        injected = true
        const data = Y.mergeUpdates([Uint8Array.from(update.data), extraUpdate])
        peer.send(JSON.stringify({ type: 'update', data: Array.from(data) }))
      })
    })
    await page.locator('#scenario-merge').click()
    await expect(page.locator('#notice')).toHaveText('FAIL: Ожидались обе вставки и исходная строка ровно по одному разу.')
    const a = await editor(page, 'A').inputValue()
    expect(a).toBe(await editor(page, 'B').inputValue())
    expect(a.split('\n').filter(line => line === duplicate.trim())).toHaveLength(2)
  })
}

test('15: snapshot comparison reports FAIL when both replicas keep A', async ({ page }) => {
  const wrongSnapshot = INSERT_A + INSERT_B + INITIAL_TEXT
  await page.routeWebSocket('ws://127.0.0.1:1234/**', socket => {
    const peer = socket.connectToServer()
    socket.onMessage(message => {
      const snapshot = JSON.parse(String(message))
      peer.send(snapshot.type === 'snapshot' && snapshot.text === INSERT_B + INITIAL_TEXT
        ? JSON.stringify({ type: 'snapshot', text: wrongSnapshot }) : message)
    })
  })
  await page.locator('#mode-overwrite').click()
  await page.locator('#scenario-merge').click()
  await expect(page.locator('#notice')).toHaveText('FAIL: Ожидался точный снимок B с исходной строкой и без вставки A.')
  await expect(editor(page, 'A')).toHaveValue(wrongSnapshot)
  await expect(editor(page, 'B')).toHaveValue(wrongSnapshot)
})

test('16: offline scenario reports FAIL when an IndexedDB write aborts after disconnect', async ({ page }) => {
  let outageReached = false
  await page.route('**/api/sync', async route => {
    const request = route.request()
    if (request.method() !== 'POST' || request.postDataJSON().online !== false) {
      await route.continue()
      return
    }
    const response = await route.fetch()
    expect(await response.json()).toEqual({ online: false })
    outageReached = true
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (value, key) {
        const request = put.call(this, value, key)
        if (this.transaction.db.name.endsWith('-crdt-A')) this.transaction.abort()
        return request
      }
    })
    await route.fulfill({ response })
  })
  await page.locator('#scenario-offline').click()
  await expect(page.locator('#notice')).toHaveText('FAIL: IndexedDB не подтвердила сохранение (A). Правки доступны в памяти. Не перезагружайте страницу.')
  expect(outageReached).toBe(true)
  await expect(panel(page, 'A').locator('[data-storage]')).toHaveText('Ошибка IndexedDB')
  await expect(panel(page, 'B').locator('[data-storage]')).toHaveText('✓ В IndexedDB')
  await expect(editor(page, 'A')).toHaveValue(INSERT_A + INITIAL_TEXT)
  await expect(editor(page, 'B')).toHaveValue(INSERT_B + INITIAL_TEXT)
  await editor(page, 'A').fill('Можно продолжить в памяти')
  await expect(editor(page, 'A')).toHaveValue('Можно продолжить в памяти')
  await expect(panel(page, 'A').locator('[data-storage]')).toHaveText('Ошибка IndexedDB')
})
