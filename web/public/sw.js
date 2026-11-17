// Service worker.
// - The interface is served from the cache: instant start, and it opens offline after one visit.
// - The servers' read-only answers listed in OFFLINE_API (on each paired server's own origin, with
//   its token) are kept, network first, so the overview and the lists still open offline; a copy
//   served offline carries x-offline-copy and x-saved-at, and the page says so (lib/api.ts,
//   savedCopies). Removing a server or erasing the data deletes them (CLEAR_PRIVATE).
// - Every other request to a server goes to the network.
// - Push: shows the notification, tapping it opens its page in a window of the app.
const APP = 'vpsadmin' // the same as APP.id in src/app.ts
const SHELL = `${APP}-shell-v1`
const PRIVATE = `${APP}-private-v1`
// Answers worth reading offline: the account and the lists a page shows
const OFFLINE_API = /^\/api\/(system|apps|services|docker\/containers|proxy|scripts|update|backup|alerts)$/

// The page and every build file it loads (scripts, styles, and the fonts those styles use)
async function precache() {
  const c = await caches.open(SHELL)
  await c.addAll(['/manifest.webmanifest', '/favicon.svg', '/fonts/google-sans-flex-latin.woff2', '/fonts/google-sans-flex-latin-ext.woff2'])
  const page = await fetch('/', { cache: 'no-cache' })
  if (!page.ok) return
  await c.put('/', page.clone())
  const assets = new Set((await page.text()).match(/\/assets\/[\w.-]+/g) ?? [])
  for (const css of [...assets].filter((a) => a.endsWith('.css'))) {
    const res = await fetch(css)
    if (res.ok) for (const a of (await res.clone().text()).match(/\/assets\/[\w.-]+/g) ?? []) assets.add(a)
  }
  await c.addAll([...assets])
}

self.addEventListener('install', (e) => {
  e.waitUntil(precache())
})

self.addEventListener('message', (e) => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting()
  // Signed out: nothing of the account stays on the device
  if (e.data?.type === 'CLEAR_PRIVATE') e.waitUntil(caches.delete(PRIVATE))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(`${APP}-shell-`) && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

// Network first; a good answer is kept with its time. Offline: the last copy, marked.
async function networkThenSaved(req) {
  const cache = await caches.open(PRIVATE)
  try {
    const res = await fetch(req)
    if (res.ok) {
      const headers = new Headers(res.headers)
      headers.set('x-saved-at', String(Date.now()))
      cache.put(req, new Response(await res.clone().blob(), { status: res.status, statusText: res.statusText, headers }))
    } else if (res.status === 401 || res.status === 404) cache.delete(req)
    return res
  } catch (err) {
    const hit = await cache.match(req)
    if (!hit) throw err
    const headers = new Headers(hit.headers)
    headers.set('x-offline-copy', '1')
    return new Response(await hit.blob(), { status: hit.status, statusText: hit.statusText, headers })
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  // A paired server (another origin, with its device token)
  if (url.origin !== location.origin) {
    if (OFFLINE_API.test(url.pathname) && req.headers.has('authorization')) e.respondWith(networkThenSaved(req))
    return
  }

  // Navigation: network first for the latest version, the cached page offline
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(SHELL).then((c) => c.put('/', copy))
          }
          return res
        })
        .catch(() => caches.match('/')),
    )
    return
  }
  // Build files (hashed names): the cache is enough
  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(
      caches.open(SHELL).then(async (cache) => {
        const hit = await cache.match(req)
        if (hit) return hit
        const res = await fetch(req)
        if (res.ok) cache.put(req, res.clone())
        return res
      }),
    )
    return
  }
  // Same names across versions (icons, manifest, fonts): network first, the copy offline
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone()
          caches.open(SHELL).then((c) => c.put(req, copy))
        }
        return res
      })
      .catch(() => caches.match(req).then((hit) => hit ?? Response.error())),
  )
})

self.addEventListener('push', (e) => {
  let data = {}
  try {
    data = e.data ? e.data.json() : {}
  } catch {
    data = {}
  }
  const title = typeof data.title === 'string' && data.title ? data.title : 'VPS Admin'
  const body = typeof data.body === 'string' && data.body ? data.body : 'Something changed'
  const tag = typeof data.tag === 'string' && data.tag ? data.tag : APP
  const url = typeof data.url === 'string' && data.url.startsWith('/') && !data.url.startsWith('//') ? data.url : '/'
  e.waitUntil(
    Promise.all([
      self.registration.showNotification(title, { body, tag, renotify: true, icon: '/icons/icon-192.png', data: { url } }),
      // Open pages refresh what they show
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => list.forEach((c) => c.postMessage({ type: 'push', tag, url }))),
    ]),
  )
})

// Open the notification's page, reusing a window of the app when there is one
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = new URL(e.notification.data?.url || '/', self.location.origin).href
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (list) => {
      const same = list.find((c) => c.url === url)
      if (same) return same.focus()
      const any = list.find((c) => new URL(c.url).origin === self.location.origin)
      if (any) {
        const nav = await any.navigate(url).catch(() => null)
        return (nav ?? any).focus()
      }
      return self.clients.openWindow(url)
    }),
  )
})
