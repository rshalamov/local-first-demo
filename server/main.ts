import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { SyncServer } from './sync.js'

const root = resolve('dist')
const sync = new SyncServer()
await sync.start()
const mime: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' }
let control = Promise.resolve()

const http = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  const url = new URL(req.url ?? '/', 'http://127.0.0.1:4173')
  if (url.pathname === '/api/sync') {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'application/json')
    if (req.method === 'POST') {
      if (req.headers.origin && !['http://127.0.0.1:4173', 'http://127.0.0.1:5173'].includes(req.headers.origin)) {
        res.writeHead(403).end(); return
      }
      let raw = ''
      for await (const chunk of req) {
        raw += String(chunk)
        if (raw.length > 200) { res.writeHead(413).end(); return }
      }
      try {
        const body: unknown = JSON.parse(raw)
        if (!body || typeof body !== 'object' || !('online' in body) || typeof body.online !== 'boolean') throw new Error('Invalid request')
        const online = body.online
        // Serialize stop/start commands, including across simultaneous tabs.
        control = control.catch(() => undefined).then(() => online ? sync.start() : sync.stop())
        await control
      } catch { res.writeHead(400).end(JSON.stringify({ error: 'Control request failed' })); return }
    } else if (req.method !== 'GET') { res.writeHead(405).end(); return }
    res.end(JSON.stringify({ online: sync.online })); return
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return }
  try {
    const pathname = decodeURIComponent(url.pathname)
    const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname))
    if (!file.startsWith(root + sep)) { res.writeHead(403).end(); return }
    const data = await readFile(file)
    res.setHeader('Content-Type', mime[extname(file)] ?? 'application/octet-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.end(req.method === 'HEAD' ? undefined : data)
  } catch { res.writeHead(404).end('Not found') }
})
http.listen(4173, '127.0.0.1', () => console.log('LocalFirst Lab: http://127.0.0.1:4173 · WebSocket :1234'))
http.on('error', error => { console.error(error); process.exitCode = 1; void sync.stop(true) })
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => { http.close(); void sync.stop(true) })
}
