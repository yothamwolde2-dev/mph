// MPH Presenter offline cache. Bump V on every release.
const V = 'mphp-1.0.0';
const SHELL = ['./', 'index.html', 'config.js?v=1.0.0', 'css/app.css?v=1.0.0', 'js/app.js?v=1.0.0', 'js/cloud.js?v=1.0.0', 'js/player.js?v=1.0.0', 'js/vendor/supabase.js', 'manifest.webmanifest', 'guide.html', 'kit/welcome.html',
  'fonts/montserrat-latin-400-normal.woff2', 'fonts/montserrat-latin-500-normal.woff2', 'fonts/montserrat-latin-600-normal.woff2', 'fonts/montserrat-latin-700-normal.woff2', 'fonts/montserrat-latin-800-normal.woff2', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
const LAZY = ['js/vendor/pdf.min.js', 'js/vendor/pdf.worker.min.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mphp-') && k !== V && k !== 'mphp-docs-v1').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(() => caches.match('index.html'))); return; }
  const lazy = LAZY.some(p => u.pathname.endsWith(p));
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (lazy && r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; })));
});
