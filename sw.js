// ==========================================================================
// ALMOXARIFADO 3.0 — SERVICE WORKER (PWA)
// Cache seguro do App Shell + fallback offline sem interferir no Supabase
// ==========================================================================

const CACHE_NAME = 'almoxarifado-v3-shell-v1';
const CDN_CACHE_NAME = 'almoxarifado-v3-cdn-v1';

const APP_SHELL_ASSETS = [
  './',
  './index.html',
  './login183.html',
  './index183.html',
  './analytics.html',
  './agenda.html',
  './manutencao.html',
  './insumos.html',
  './historico%20operacao.html',
  './historico%20notebooks.html',
  './material%20de%20estudo.html',
  './TVs%20em%20circulacao.html',
  './TVs%20em%20estoque.html',
  './TVs%20instaladas.html',
  './Tvs%20novas.html',
  './manifest.json',
  './app.js',
  './login.js',
  './js/auth.js',
  './js/supabase_sync.js',
  './js/v3_core.js',
  './js/pwa.js',
  './js/jspdf.umd.min.js',
  './js/jspdf.plugin.autotable.min.js',
  './css/v3_theme.css',
  './css/responsive.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/icon.svg',
  './Arquivo_2026/saidas_operacao_2026.json'
];

const CDN_HOSTS = [
  'unpkg.com',
  'cdn.jsdelivr.net',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        APP_SHELL_ASSETS.map(async (asset) => {
          try {
            const response = await fetch(asset, { cache: 'no-cache' });
            if (response && response.ok) {
              await cache.put(asset, response);
            }
          } catch (err) {
            // Ignora falha individual para não impedir a instalação do SW
          }
        })
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const allowedCaches = new Set([CACHE_NAME, CDN_CACHE_NAME]);
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (!allowedCaches.has(key)) {
            return caches.delete(key);
          }
        })
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Nunca interceptar chamadas ao Supabase (mantém sincronização sempre em tempo real)
  if (url.hostname.includes('supabase.co')) {
    return;
  }

  // Assets de CDNs externas: Cache com atualização em segundo plano (Stale-While-Revalidate)
  if (url.origin !== self.location.origin) {
    if (CDN_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith('.' + host))) {
      event.respondWith(
        caches.open(CDN_CACHE_NAME).then(async (cache) => {
          const cached = await cache.match(request);
          const networkPromise = fetch(request).then((networkRes) => {
            if (networkRes && (networkRes.ok || networkRes.type === 'opaque')) {
              cache.put(request, networkRes.clone());
            }
            return networkRes;
          }).catch(() => null);

          return cached || (await networkPromise) || Response.error();
        })
      );
    }
    return;
  }

  // Arquivos locais do sistema (HTML, CSS, JS, JSON, XLSX, Ícones): Network-First com fallback offline
  event.respondWith(
    fetch(request)
      .then((networkRes) => {
        if (networkRes && networkRes.ok) {
          const copy = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return networkRes;
      })
      .catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;

        if (request.mode === 'navigate') {
          return (await caches.match('./index.html')) || (await caches.match('./login183.html'));
        }
        return Response.error();
      })
  );
});
