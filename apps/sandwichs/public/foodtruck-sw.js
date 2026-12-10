// Service worker of the food truck's till (/foodtruck), registered with scope /foodtruck (so it has
// to sit at the root). Bruno turns the tablet's 4G off to save battery, so the till must open
// without network:
// - the page: network first (fresh menu), but after 3 s or offline, the last copy that loaded;
// - its scripts, styles and logo: from the cache.
// Whenever a fresh copy of the page is saved (at install, then on every opening with network), the
// files it refers to are saved with it and those of older deploys are dropped. (At install it
// downloads the page itself: after the login, Next.js shows the till without loading a new page,
// so nothing has passed through the worker yet.)
const CACHE = 'foodtruck-v1'
const PAGE = '/foodtruck'
const NETWORK_TIMEOUT_MS = 3000

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(fetch(PAGE).then(savePage).catch(() => {}))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('foodtruck-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  if (request.mode === 'navigate' && url.pathname === PAGE) {
    event.respondWith(openPage(request, event))
  } else if (isAsset(url)) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request)))
  }
})

async function openPage(request, event) {
  const network = fetch(request).then((response) => {
    event.waitUntil(savePage(response.clone()).catch(() => {}))
    return response
  })
  const cached = await caches.match(PAGE)
  if (!cached) return network
  const timeout = new Promise((resolve) => setTimeout(() => resolve(cached), NETWORK_TIMEOUT_MS))
  return Promise.race([network.catch(() => cached), timeout])
}

const isAsset = (url) => url.pathname.startsWith('/_next/static/') || url.pathname === '/suricate.png'

// Files of the page: in its HTML as "/_next/static/…", in Next.js's inline data as "static/…".
const STATIC_RE = /(?:\/_next\/)?static\/(?:chunks|css|media)\/[^"'\\\s)]+/g

async function savePage(response) {
  // Only a real copy of the page: not the login it redirects to when the session has expired.
  if (!response.ok || response.redirected) return
  const html = await response.clone().text()
  const assets = new Set(['/suricate.png'])
  for (const match of html.match(STATIC_RE) ?? []) assets.add(match.startsWith('/') ? match : `/_next/${match}`)

  const cache = await caches.open(CACHE)
  for (const asset of assets) {
    // One missing file must not stop the page from being kept (the file may not be needed).
    if (!(await cache.match(asset))) await cache.add(asset).catch(() => {})
  }
  await cache.put(PAGE, response)
  for (const request of await cache.keys()) {
    const url = new URL(request.url)
    if (isAsset(url) && !assets.has(url.pathname + url.search)) await cache.delete(request)
  }
}
