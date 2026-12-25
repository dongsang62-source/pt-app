// 앱 껍데기만 캐시. 건강 데이터는 IndexedDB에만 있고 여기서 다루지 않는다.
const CACHE = 'pt-shell-v3'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html'])))
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  )
  self.clients.claim()
})

// 네트워크 먼저, 끊기거나 파일이 없으면 캐시.
// 첫 화면은 늘 서버에 새것인지 묻는다(안 그러면 배포 뒤 10분 동안 옛 첫 화면이 없어진 파일을 불러 빈 화면이 됨)
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return
  e.respondWith(
    fetch(e.request, e.request.url.includes('/assets/') ? undefined : { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) return caches.match(e.request).then((r) => r || res)
        const copy = res.clone()
        caches.open(CACHE).then((c) => c.put(e.request, copy))
        return res
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html'))),
  )
})
