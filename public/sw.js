// Service worker do Divvi — app shell offline + cache de assets estáticos.
// Estratégia conservadora: só intercepta GET de mesma origem; nunca toca em
// chamadas ao Supabase ou a APIs externas.
const CACHE = 'divvi-v1';
const APP_SHELL = ['/', '/index.html', '/favicon.svg', '/manifest.webmanifest', '/icon-maskable.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(APP_SHELL)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // deixa Supabase/externos passarem direto

  // Navegação (SPA): tenta a rede, cai no app shell em cache quando offline.
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('/index.html')));
    return;
  }

  // Assets com hash no nome e arquivos do shell: cache-first com revalidação.
  if (url.pathname.startsWith('/assets/') || APP_SHELL.includes(url.pathname)) {
    event.respondWith(
      caches.match(req).then((hit) =>
        hit || fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        }).catch(() => hit),
      ),
    );
  }
});
