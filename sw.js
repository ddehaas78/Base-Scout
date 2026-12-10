// Base Scout offline (the installed app, and the site without internet): build.py writes it next to index.html with
// this build's versions. The page comes from the internet when there is one, else from here; the other files are kept
// once fetched: the page's own (gen.js, lang/*.js, a new set at each version) and the game's files, the 3D library and
// the fonts (their addresses carry their version, so they never change: kept across versions).
const SITE = 'bs-site-2045e4dc30', EXT = 'bs-ext-1', LANG_V = '033bb5ebab';
const FIRST = ['./', 'gen.js?v=98edcfb7a4', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const HOME = new URL('./', location).pathname;   // the page: the folder's address, or index.html in it
const HOSTS = ['raw.githubusercontent.com', 'cdn.jsdelivr.net', 'unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SITE).then(c => c.addAll(FIRST.map(u => new Request(u, { cache: u === './' ? 'reload' : 'default' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {   // the files of older versions go
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('bs-site-') && k !== SITE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// the page tells which language it shows (loaded before this worker was there): kept for next time
self.addEventListener('message', e => {
  const l = e.data && e.data.lang;
  if (/^(fr|es|de|it|pt|pl|nl)$/.test(l)) e.waitUntil(caches.open(SITE).then(c => { const u = `lang/${l}.js?v=${LANG_V}`; return c.match(u).then(m => m || c.add(u)); }).catch(() => {}));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || (r.cache === 'only-if-cached' && r.mode !== 'same-origin')) return;
  if (r.mode === 'navigate') {
    if (u.pathname !== HOME && u.pathname !== HOME + 'index.html') return;
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const c = res.clone(); e.waitUntil(caches.open(SITE).then(k => k.put('./', c))); }
      return res;
    }).catch(() => caches.open(SITE).then(k => k.match('./')).then(m => m || Response.error())));
  } else if (u.origin === location.origin) e.respondWith(keep(e, SITE, r));
  // fetched again as CORS: a readable answer is kept as it is (an opaque one would count for megabytes)
  else if (HOSTS.includes(u.hostname)) e.respondWith(keep(e, EXT, new Request(r.url, { mode: 'cors', credentials: 'omit' })));
});
function keep(e, name, req) {
  return caches.open(name).then(c => c.match(req.url).then(m => m || fetch(req).then(res => {
    if (res.ok) { const k = res.clone(); e.waitUntil(c.put(req.url, k)); }
    return res;
  }, () => fetch(e.request))));
}
