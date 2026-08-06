const CACHE = 'culina-v2'
const SCOPE_URL = new URL('./', self.registration.scope).href
const APP_SHELL = [SCOPE_URL, new URL('manifest.webmanifest', SCOPE_URL).href, new URL('culina-chef.svg', SCOPE_URL).href]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('culina-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

async function cacheResponse(request, response) {
  if (response.ok) await (await caches.open(CACHE)).put(request, response.clone())
  return response
}

async function navigate(request) {
  try {
    return await cacheResponse(request, await fetch(request))
  } catch {
    const cachedRoute = await caches.match(request)
    if (cachedRoute) return cachedRoute
    const shell = await caches.match(SCOPE_URL)
    if (shell) return shell
    return new Response('<!doctype html><title>Culina is offline</title><h1>Culina is temporarily offline</h1><p>Reconnect and try again.</p>', {
      status: 503,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)

  if (event.request.mode === 'navigate') {
    event.respondWith(navigate(event.request))
    return
  }

  if (url.origin === self.location.origin || event.request.destination === 'image') {
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => cacheResponse(event.request, response))),
    )
  }
})
