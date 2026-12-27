// Aplikacija se otvara i bez interneta. Prvo mreža, a spremljena kopija služi kad mreže nema ili kasni.
// Podatke firme ovdje ne spremamo: njih na uređaju čuva i briše Firebase.
const IME = 'pituro-2';
const OSNOVNO = ['./', 'css/app.css', 'js/app.js', 'js/dom.js', 'js/ikone.js', 'js/datumi.js', 'js/pravila.js', 'js/postavke.js', 'js/raspored.js', 'js/moj.js', 'js/poslovi.js', 'js/upiti.js', 'js/ljudi.js', 'js/prijava.js',
  'js/spremiste-baza.js', 'js/spremiste-ogled.js', 'vendor/firebase.js', 'manifest.webmanifest', 'icons/192.png', 'fonts/logo.woff2', 'fonts/source-sans-3-latin-wght-normal.woff2', 'fonts/source-sans-3-latin-ext-wght-normal.woff2',
  ...['500', '600', '700'].flatMap(d => [`fonts/barlow-latin-${d}-normal.woff2`, `fonts/barlow-latin-ext-${d}-normal.woff2`])];
addEventListener('install', e => e.waitUntil(caches.open(IME).then(c => c.addAll(OSNOVNO)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('pituro-') && x !== IME).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(IME), kopija = await c.match(e.request, {ignoreSearch: true});
    const mreza = fetch(e.request).then(o => { if (o.ok) c.put(e.request, o.clone()); return o });
    if (!kopija) return mreza;
    mreza.catch(() => {});
    return Promise.race([mreza.catch(() => kopija), new Promise(r => setTimeout(r, 2500, kopija))]);
  })());
});
