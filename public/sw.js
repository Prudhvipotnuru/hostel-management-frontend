/*
 * A pass-through service worker.
 *
 * It caches nothing on purpose: Staywise is a live app whose pages and data
 * change with every deploy, and a stale shell would show old rent figures.
 * It exists so the browser offers "Add to home screen" and the app opens
 * full-screen like an installed app.
 */
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  event.respondWith(fetch(event.request))
})
