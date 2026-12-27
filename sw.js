/* Stránka se bere ze sítě (nová verze hned), bez signálu z paměti. Ostatní soubory z paměti. */
const V = 'sari-5725076769', OCR = 'sari-ocr-1';
const SHELL = ['./', 'manifest.webmanifest', 'ikona-180.png', 'ikona-192.png', 'pismo.woff2', 'pismo-ext.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('sari-') && n !== V && n !== OCR).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
const page = async e => {
  const c = await caches.open(V), old = await c.match('./');
  const net = fetch('./', { cache: 'no-cache' }).then(async r => { if (r.ok) await c.put('./', r.clone()); return r.ok || !old ? r : old; });
  e.waitUntil(net.catch(() => {}));
  if (!old) return net;
  return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(() => ok(old), 3500))]);
};
const file = async (req, name) => {
  const c = await caches.open(name), hit = await c.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) await c.put(req.url.split('?')[0], r.clone());
  return r;
};
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL('./', self.location).pathname;
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(base)) return;
  const p = u.pathname.slice(base.length);
  if (e.request.mode === 'navigate') e.respondWith(page(e));
  else if (p === 'verze.json' || p === 'sw.js') return;
  else e.respondWith(file(e.request, p.startsWith('ocr/') ? OCR : V));
});
