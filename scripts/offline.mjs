// Precache the exact build so the installed web app can reload without a connection.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map(
    (entry) =>
      (entry.parentPath || entry.path).replace(/^dist\/?/, '') +
      '/' +
      entry.name,
  )
  .map((path) => './' + path.replace(/^\//, ''))
  .sort()
const hash = createHash('sha256')
for (const file of files) hash.update(await readFile('dist/' + file))
const revision = hash.digest('hex').slice(0, 16)
await writeFile(
  'dist/sw.js',
  `
const prefix = 'skillmap-' + self.registration.scope + '-'
const cacheName = prefix + '${revision}'
const files = ${JSON.stringify(files)}
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)))
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return
  event.respondWith(caches.open(cacheName).then(async cache => {
    const match = await cache.match(event.request.mode === 'navigate' ? './index.html' : event.request, { ignoreVary:true })
    return match || fetch(event.request)
  }))
})
`,
)
