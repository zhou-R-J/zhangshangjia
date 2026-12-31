'use strict';
const key = 'xiaozhou-shell-v311-fast';
const scope = self.registration.scope;
const entry = new URL('./', scope).href;
const index = new URL('./index.html', scope).href;
const assets = new Set(['manifest.webmanifest','icon.svg','icon-512.png','apple-touch-icon.png']
  .map(file => new URL(file, scope).href));

async function installShell() {
  const response = await fetch(entry, {cache:'reload'});
  if (!response.ok) throw new Error('Unable to cache the app shell');
  const cache = await caches.open(key);
  await Promise.all([cache.put(entry, response.clone()), cache.put(index, response.clone())]);
  await self.skipWaiting();
}

self.addEventListener('install', event => event.waitUntil(installShell()));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(name => name.startsWith('xiaozhou-shell-') && name !== key).map(name => caches.delete(name)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  url.search = '';
  const isEntry = request.mode === 'navigate' || url.href === entry || url.href === index;
  if (!isEntry && !assets.has(url.href)) return;
  event.respondWith(caches.open(key).then(async cache => {
    const cached = await cache.match(isEntry ? entry : request);
    if (cached) return cached;
    const response = await fetch(request);
    if (!isEntry && response.ok && response.type === 'basic') {
      await cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  }));
});
