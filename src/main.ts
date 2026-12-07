import './style.css'
import { INITIAL_TEXT, INSERT_A, INSERT_B } from '../shared/document'
import type { Mode, ReplicaId } from '../shared/protocol'
import { Replica, type Log } from './replica'
import { LocalStore } from './storage'

function element<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector)
  if (!found) throw new Error(`Missing ${selector}`)
  return found
}
const params = new URLSearchParams(location.search)
let room = params.get('room') ?? 'rehearsal'
if (!/^[a-zA-Z0-9-]{1,80}$/.test(room)) room = 'rehearsal'
let mode: Mode = params.get('mode') === 'overwrite' ? 'overwrite' : 'crdt'
let replicas: Replica[] = []
let busy = false
let serverOnline = false
let serverKnown = false
let logCount = 0
const log: Log = (actor, message, kind = 'info') => {
  const li = document.createElement('li')
  li.className = kind
  for (const value of [new Date().toLocaleTimeString('ru-RU', { hour12: false }), actor, message]) {
    const span = document.createElement('span')
    span.textContent = value
    li.append(span)
  }
  const list = element<HTMLOListElement>('#event-log')
  list.prepend(li)
  if (++logCount > 160) { list.lastChild?.remove(); logCount = 160 }
}
function notice(text: string, error = false): void {
  const node = element<HTMLElement>('#notice')
  node.textContent = text
  node.classList.toggle('error', error)
}
function updateURL(): void {
  const url = new URL(location.href)
  url.searchParams.set('room', room)
  url.searchParams.set('mode', mode)
  history.replaceState(null, '', url)
}
function render(): void {
  for (const replica of replicas) {
    const panel = element<HTMLElement>(`#replica-${replica.id}`)
    const find = <T extends HTMLElement>(selector: string): T => panel.querySelector<T>(selector)!
    const editor = find<HTMLTextAreaElement>('textarea')
    if (editor.value !== replica.text) {
      const start = editor.selectionStart
      const end = editor.selectionEnd
      editor.value = replica.text
      if (document.activeElement === editor) editor.setSelectionRange(Math.min(start, editor.value.length), Math.min(end, editor.value.length))
    }
    editor.disabled = !replica.ready || busy
    const online = replica.network === 'connected' || replica.network === 'synced'
    find('[data-network]').textContent = { offline: 'Отключена', connecting: 'Подключение…', connected: 'Обмен…', synced: 'Подключена · обмен выполнен' }[replica.network]
    find('[data-network]').classList.toggle('online', online)
    find('[data-storage]').textContent = { loading: 'Загрузка…', saving: 'Сохранение…', saved: '✓ В IndexedDB', error: 'Ошибка IndexedDB' }[replica.storage]
    find('[data-storage]').dataset.storage = replica.storage
    find('[data-chars]').textContent = `${replica.text.length} символов`
    find('[data-traffic]').textContent = `↑ ${replica.sent}  ↓ ${replica.received}`
    find('[data-database]').textContent = replica.database
    find('[data-vector]').textContent = replica.vector
    find('[data-bytes]').textContent = `${replica.bytes} B${mode === 'crdt' ? ' · полный Yjs update' : ' · UTF-8'}`
    find('[data-acks]').textContent = `${replica.acknowledgements} · ревизия ${replica.lastServer?.revision ?? '—'}`
    find('summary > span').textContent = mode === 'crdt' ? 'Y.Doc / IndexedDB' : 'Snapshot / IndexedDB'
    find<HTMLButtonElement>('[data-connect]').disabled = busy || !replica.ready || replica.network !== 'offline'
    find<HTMLButtonElement>('[data-disconnect]').disabled = busy || replica.network === 'offline'
    find<HTMLButtonElement>('[data-insert]').disabled = busy || !replica.ready
  }
  const equal = replicas.length === 2 && replicas[0]!.text === replicas[1]!.text
  element('#convergence').textContent = equal ? '● Тексты копий совпадают' : '● Тексты копий различаются'
  element('#convergence').classList.toggle('diverged', !equal)
  element('#room-label').textContent = `room / ${room}`
  for (const value of ['crdt', 'overwrite']) {
    const button = element<HTMLButtonElement>(`#mode-${value}`)
    button.setAttribute('aria-pressed', String(mode === value))
    button.disabled = busy
  }
  for (const id of ['reset', 'scenario-merge', 'scenario-offline', 'scenario-replay']) element<HTMLButtonElement>(`#${id}`).disabled = busy
  element<HTMLButtonElement>('#server-toggle').disabled = busy || !serverKnown
  element('#server-status').textContent = !serverKnown ? 'HTTP-сервер недоступен' : serverOnline ? 'Работает · остановить' : 'Остановлен · запустить'
  element('#server-toggle').classList.toggle('offline', !serverOnline)
  element('#explanation-title').textContent = mode === 'crdt' ? 'Слияние операций' : 'Последний снимок побеждает'
  element('.flow span:nth-of-type(2)').textContent = mode === 'crdt' ? 'Y.Doc' : 'Snapshot'
  element('#explanation-text').textContent = mode === 'crdt'
    ? 'Yjs хранит операции с идентификаторами. Все доставленные изменения объединяются, повтор того же update не создаёт дубликатов.'
    : 'Сервер заменяет весь документ каждым полученным снимком. Последний по порядку получения снимок может затереть параллельную правку.'
}
async function mount(): Promise<void> {
  replicas = (['A', 'B'] as ReplicaId[]).map(id => new Replica(id, room, mode, log, render))
  for (const replica of replicas) {
    const panel = element<HTMLElement>(`#replica-${replica.id}`)
    panel.querySelector<HTMLTextAreaElement>('textarea')!.oninput = event => replica.edit((event.target as HTMLTextAreaElement).value)
    panel.querySelector<HTMLButtonElement>('[data-connect]')!.onclick = () => replica.connect()
    panel.querySelector<HTMLButtonElement>('[data-disconnect]')!.onclick = () => replica.disconnect()
    panel.querySelector<HTMLButtonElement>('[data-insert]')!.onclick = () => replica.insert(replica.id === 'A' ? INSERT_A : INSERT_B)
  }
  await Promise.all(replicas.map(replica => replica.initialize()))
  updateURL()
  render()
}
async function replace(nextMode: Mode, reset: boolean): Promise<void> {
  await Promise.all(replicas.map(replica => replica.destroy()))
  if (reset) {
    // Drop both modes in the old room; a fresh room also isolates server history.
    for (const method of ['crdt', 'overwrite']) for (const id of ['A', 'B']) {
      await LocalStore.remove(`localfirst-v1-${room}-${method}-${id}`)
    }
    room = `lab-${crypto.randomUUID().slice(0, 12)}`
  }
  mode = nextMode
  await mount()
  log('LAB', reset ? 'Новый эксперимент · локальные данные прежней комнаты удалены' : `Режим: ${mode}`)
}
async function server(online: boolean): Promise<void> {
  const response = await fetch('/api/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ online }) })
  if (!response.ok) throw new Error(`Сервер: HTTP ${response.status}`)
  serverOnline = online
  serverKnown = true
  log('SRV', online ? 'WebSocket listener :1234 запущен' : 'WebSocket listener :1234 закрыт; соединения разорваны', online ? 'info' : 'warn')
  render()
}
async function waitFor(condition: () => boolean): Promise<void> {
  const start = Date.now()
  while (!condition()) {
    if (Date.now() - start > 10000) throw new Error('Время ожидания обмена истекло. Проверьте Node.js-сервер.')
    await new Promise(resolve => setTimeout(resolve, 40))
  }
}
async function run(action: () => Promise<void>, failurePrefix = ''): Promise<void> {
  if (busy) return
  busy = true
  render()
  try { await action() }
  catch (error) {
    const message = failurePrefix + (error instanceof Error ? error.message : String(error))
    notice(message, true)
    log('LAB', message, 'warn')
  }
  finally { busy = false; render() }
}
async function merge(): Promise<void> {
  await server(true)
  await replace(mode, true)
  notice('Обе реплики отключены. Вносим независимые вставки; затем доставляем A → сервер, B → сервер.')
  const [a, b] = replicas as [Replica, Replica]
  a.insert(INSERT_A)
  b.insert(INSERT_B)
  await Promise.all(replicas.map(replica => replica.waitForWrites()))
  a.connect()
  await waitFor(() => a.network === 'synced')
  b.connect()
  // The server sends state after the document message on each socket. Wait
  // for both clients to see B's revision before comparing their local text.
  await waitFor(() => b.network === 'synced' && b.lastServer !== undefined &&
    a.lastServer?.revision === b.lastServer.revision)
  await Promise.all(replicas.map(replica => replica.waitForWrites()))
  if (a.text !== b.text) throw new Error('Тексты реплик различаются после обмена.')
  if (mode === 'crdt') {
    const expected = (INSERT_A + INSERT_B + INITIAL_TEXT).split('\n').sort()
    const actual = a.text.split('\n').sort()
    if (actual.length !== expected.length || actual.some((line, i) => line !== expected[i])) {
      throw new Error('Ожидались обе вставки и исходная строка ровно по одному разу.')
    }
  } else if (a.text !== INSERT_B + INITIAL_TEXT) {
    throw new Error('Ожидался точный снимок B с исходной строкой и без вставки A.')
  }
  notice(mode === 'crdt' ? 'CRDT: обе вставки есть в каждой реплике. Порядок параллельных строк определяется Yjs и может отличаться между запусками.'
    : 'Перезапись: последний снимок B заменил документ целиком. Вставка A «Сделать API» потеряна.')
}
element<HTMLButtonElement>('#scenario-merge').onclick = () => void run(merge, 'FAIL: ')
element<HTMLButtonElement>('#scenario-offline').onclick = () => void run(async () => {
  await server(true)
  await replace('crdt', true)
  for (const replica of replicas) replica.connect()
  await waitFor(() => replicas.every(replica => replica.network === 'synced'))
  await server(false)
  await waitFor(() => replicas.every(replica => replica.network === 'offline'))
  replicas[0]!.insert(INSERT_A)
  replicas[1]!.insert(INSERT_B)
  await Promise.all(replicas.map(replica => replica.waitForWrites()))
  const unsaved = replicas.filter(replica => replica.storage !== 'saved').map(replica => replica.id)
  if (unsaved.length > 0) {
    throw new Error(`IndexedDB не подтвердила сохранение (${unsaved.join(', ')}). Правки доступны в памяти. Не перезагружайте страницу.`)
  }
  notice('WebSocket listener остановлен, HTTP-сервер доступен. Разные правки сохранены в отдельных IndexedDB. Перезагрузите страницу, затем запустите синхронизацию и подключите обе реплики.')
}, 'FAIL: ')
element<HTMLButtonElement>('#scenario-replay').onclick = () => void run(async () => {
  if (mode !== 'crdt' || replicas.some(replica => replica.network !== 'synced')) {
    notice('Сначала запустите сценарий 01 в режиме Yjs CRDT.', true); return
  }
  const before = replicas.map(replica => replica.text)
  const counts = replicas.map(replica => replica.received)
  const ack = replicas[0]!.acknowledgements
  replicas[0]!.replay()
  await waitFor(() => replicas[0]!.acknowledgements > ack && replicas.every((replica, i) => replica.received >= counts[i]! + 3))
  const unchanged = replicas.every((replica, i) => replica.text === before[i])
  if (!unchanged) throw new Error('Повторная доставка изменила текст')
  notice('Идемпотентность проверена: сервер повторно доставил один и тот же Yjs update ×3 каждой реплике; текст не изменился.')
})
for (const value of ['crdt', 'overwrite'] as const) element<HTMLButtonElement>(`#mode-${value}`).onclick = () => void run(async () => {
  await replace(value, false)
  notice('Режим изменён. У каждого режима отдельные локальные данные. Сценарий 01 начинает чистый эксперимент.')
})
element<HTMLButtonElement>('#reset').onclick = () => void run(async () => {
  await replace(mode, true)
  notice('Эксперимент сброшен. Общий начальный документ, обе реплики отключены.')
})
element<HTMLButtonElement>('#server-toggle').onclick = () => void run(() => server(!serverOnline))
element<HTMLButtonElement>('#clear-log').onclick = () => { element('#event-log').replaceChildren(); logCount = 0 }
async function refreshServer(): Promise<void> {
  try {
    const response = await fetch('/api/sync')
    const result: unknown = await response.json()
    serverKnown = Boolean(result && typeof result === 'object' && 'online' in result && typeof result.online === 'boolean')
    if (serverKnown) serverOnline = (result as { online: boolean }).online
  } catch { serverKnown = false }
  render()
}
async function initializeShell(): Promise<void> {
  const status = element('#shell-status')
  if (import.meta.env.DEV) { status.textContent = 'Оболочка: SW только в production-сборке'; return }
  if (!('serviceWorker' in navigator)) { status.textContent = 'Оболочка: Service Worker не поддерживается'; return }
  try {
    await navigator.serviceWorker.register('/sw.js')
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) await new Promise<void>(resolve => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true }))
    status.textContent = '✓ Оболочка доступна офлайн'
  } catch { status.textContent = 'Оболочка: кэш недоступен; нужен HTTP-сервер' }
}
await mount()
await refreshServer()
void initializeShell()
// Polling observes control state only; document data never travels over HTTP.
setInterval(() => { if (!busy) void refreshServer() }, 5000)
window.addEventListener('pagehide', () => replicas.forEach(replica => replica.disconnect()))
