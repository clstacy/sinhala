/* Lets the course open and speak without a connection, and makes it installable on a phone.
   The page itself always comes fresh from the network when there is one, so an update shows up on the next visit.
   The sound file is large, so the saved copy is used until index.html asks for a new version of it (audio.js?v=...). */
const CACHE = 'learn-sinhala', SHELL = ['./', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const keep = async (request, response) => {
  const c = await caches.open(CACHE); await c.put(request, response);
  if (request.url.includes('audio.js')) for (const old of await c.keys()) if (old.url.includes('audio.js') && old.url !== request.url) await c.delete(old);
};
const fresh = async (e, signal) => { const r = await fetch(e.request, signal ? { signal } : undefined); if (r.ok) e.waitUntil(keep(e.request, r.clone())); return r; };

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(f => c.add(f))))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('audio.js')) {
    e.respondWith(caches.match(e.request).then(hit => hit || fresh(e)).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
    return;
  }
  e.respondWith((async () => {
    const saved = await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await caches.match('./'));
    if (!saved) return fresh(e);
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 4000); // a weak signal should not mean a blank screen
    try { return await fresh(e, stop.signal); } catch { return saved; } finally { clearTimeout(t); }
  })());
});
