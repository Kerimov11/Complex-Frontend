/* Buz Arenası service worker.
 *
 * Məqsəd: sayt qabığı (HTML, JS, CSS, şəkillər) bir dəfə yükləndikdən sonra internet olmadan da açılsın ki,
 * «Biletlərim» səhifəsi və QR biletlər arena girişində zəif şəbəkədə işləsin.
 *
 * Toxunmadıqları: API sorğuları (başqa mənşədir), POST sorğuları, böyük media (mp4) və xarici resurslar.
 * Giriş tələb edən məlumat bu fayl tərəfindən KEŞLƏNMİR — o, səhifənin öz kodu tərəfindən saxlanılır və
 * çıxışda silinir.
 *
 * Yeni versiya buraxanda VERSION dəyərini artırın: köhnə keşlər activate zamanı silinir.
 */
const VERSION = 'v1'
const SHELL_CACHE = `ha-shell-${VERSION}`
const ASSET_CACHE = `ha-assets-${VERSION}`
const MAX_ASSET_ENTRIES = 150
const SHELL_URLS = ['/', '/manifest.webmanifest', '/favicon.png', '/icons/icon-192.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('ha-') && key !== SHELL_CACHE && key !== ASSET_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || request.headers.has('range')) return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (/\.(mp4|webm|mov)$/i.test(url.pathname)) return

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstShell(request))
    return
  }
  if (url.pathname.startsWith('/assets/')) {
    // Fayl adlarında hash var: məzmun dəyişəndə ad da dəyişir, ona görə keşdən oxumaq təhlükəsizdir.
    event.respondWith(cacheFirst(request))
    return
  }
  if (
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/favicon.png' ||
    url.pathname === '/manifest.webmanifest' ||
    ['image', 'font'].includes(request.destination)
  ) {
    event.respondWith(staleWhileRevalidate(request))
  }
})

// Səhifə naviqasiyası: əvvəl şəbəkə (həmişə təzə index.html), şəbəkə yoxdursa keşlənmiş qabıq.
// Bütün marşrutlar eyni SPA qabığını istifadə edir, ona görə '/' açarı ilə saxlanılır.
async function networkFirstShell(request) {
  const cache = await caches.open(SHELL_CACHE)
  try {
    const response = await fetch(request)
    if (response.ok && response.type === 'basic') {
      cache.put('/', response.clone())
    }
    return response
  } catch {
    const cached = await cache.match('/')
    if (cached) return cached
    return new Response('Oflayn rejim: səhifə yüklənə bilmədi. İnternetə qoşulub yenidən cəhd edin.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSET_CACHE)
  const cached = await cache.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok && response.type === 'basic') {
    cache.put(request, response.clone())
    trimCache(cache, MAX_ASSET_ENTRIES)
  }
  return response
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(ASSET_CACHE)
  const cached = await cache.match(request)
  const network = fetch(request)
    .then((response) => {
      if (response.ok && response.type === 'basic') {
        cache.put(request, response.clone())
        trimCache(cache, MAX_ASSET_ENTRIES)
      }
      return response
    })
    .catch(() => null)
  if (cached) return cached
  const response = await network
  return response || Response.error()
}

// Ən köhnə qeydləri silir ki, bir neçə buraxılışdan sonra keş şişməsin.
async function trimCache(cache, maxEntries) {
  const keys = await cache.keys()
  if (keys.length <= maxEntries) return
  await Promise.all(keys.slice(0, keys.length - maxEntries).map((key) => cache.delete(key)))
}
