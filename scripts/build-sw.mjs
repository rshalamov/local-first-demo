import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const assets = (await readdir('dist/assets')).map(file => `/assets/${file}`)
const files = ['/', '/index.html', '/talk.html', '/icon.svg', ...assets]
const hash = createHash('sha256')
for (const file of files.filter(file => file !== '/')) hash.update(await readFile(`dist${file}`))
const version = hash.digest('hex').slice(0, 16)
const worker = `// Generated from the production build. No API responses/document data cached here.
const CACHE = 'localfirst-shell-${version}';
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('localfirst-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !FILES.includes(url.pathname)) return;
  event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(url.pathname)) || fetch(event.request)));
});
`
await writeFile('dist/sw.js', worker)
console.log(`Service Worker: ${files.length} local files, cache ${version}`)
