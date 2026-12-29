// Offline support. On install the whole app is cached (the page, every asset it
// references and the files those scripts reference, e.g. the AI worker), so it
// works offline right after the first visit.
// Pages: network first (always fresh when online), cache as fallback.
// Other same-origin files: cache first, refreshed in the background.
// Cross-origin requests (the online game server) are left alone.
const CACHE = 'ttl-v4'

const findAssets = (text) =>
  [...text.matchAll(/\/?assets\/[\w.-]+\.(?:js|css|webp|png|svg|woff2?)/g)].map((m) => (m[0].startsWith('/') ? m[0] : `/${m[0]}`))

async function precache() {
  const cache = await caches.open(CACHE)
  const page = await fetch('/', { cache: 'no-store' })
  const html = await page.clone().text()
  await cache.put('/', page)
  const queue = ['/manifest.webmanifest', '/icon.svg', ...findAssets(html)]
  const seen = new Set(queue)
  for (let i = 0; i < queue.length; i++) {
    const response = await fetch(queue[i])
    if (!response.ok) continue
    if (queue[i].endsWith('.js')) {
      for (const asset of findAssets(await response.clone().text())) {
        if (!seen.has(asset)) {
          seen.add(asset)
          queue.push(asset)
        }
      }
    }
    await cache.put(queue[i], response)
  }
}

self.addEventListener('install', (event) => {
  // A failed precache must not block the install: runtime caching still fills the cache.
  event.waitUntil(precache().catch((error) => console.error('Precache failed:', error)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put('/', copy))
          return response
        })
        .catch(() => caches.match('/', { ignoreVary: true }))
    )
    return
  }

  event.respondWith(
    // ignoreVary: module scripts carry an Origin header the precached copies were fetched without.
    caches.match(request, { ignoreVary: true }).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() => cached)
      return cached || network
    })
  )
})
