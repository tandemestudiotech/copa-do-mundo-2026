// Service Worker: o app inteiro fica salvo no aparelho e abre 100% offline.
// Arquivos do site: entrega do cache na hora e atualiza em segundo plano (próxima abertura já vem nova).
// Fontes do Google e escudos das seleções: guardados no primeiro acesso.
const VERSION = 'copa2026-v2';
const PRECACHE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/styles.css',
  'css/guide.css',
  'js/app.js',
  'js/utils.js',
  'js/modal.js',
  'js/tournament.js',
  'js/components/matchCard.js',
  'js/components/groupTable.js',
  'js/views/matches.js',
  'js/views/groups.js',
  'js/views/bracket.js',
  'js/views/stats.js',
  'data/teams.json',
  'data/stadiums.json',
  'data/matches.json',
  'data/awards.json',
  'assets/favicon.png',
  'assets/caze-tv.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  ...['akron', 'arrowhead', 'att', 'azteca', 'bbva', 'bc-place', 'bmo-field', 'gillette', 'hard-rock',
    'levis', 'lincoln-financial', 'lumen', 'mercedes-benz', 'metlife', 'nrg', 'sofi'].map((s) => `assets/stadiums/${s}.webp`),
];
const RUNTIME_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'assets.football-logos.cc'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === location.origin) {
    // Navegação (qualquer URL do app) → index.html; o resto pelo caminho exato.
    const key = req.mode === 'navigate' ? 'index.html' : req;
    e.respondWith(
      caches.open(VERSION).then(async (cache) => {
        const cached = await cache.match(key, { ignoreSearch: true });
        const fresh = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(key, res.clone());
            return res;
          })
          .catch(() => cached);
        if (cached) {
          e.waitUntil(fresh);
          return cached;
        }
        return fresh;
      }),
    );
    return;
  }

  if (RUNTIME_HOSTS.includes(url.hostname)) {
    e.respondWith(
      caches.open(`${VERSION}-ext`).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
        return res;
      }),
    );
  }
});
