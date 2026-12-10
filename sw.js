// Base Scout offline (the installed app, and the site without internet): build.py writes it next to index.html with
// this build's versions. The page opens at once from what is kept here; a new version comes as a new worker (this file
// changes with every build): it keeps the new page and its files, then takes over, and the page offers to reload.
// The other files are kept once fetched: the page's own (lang/*.js, a new set at each version) and the game's files,
// the 3D library (their addresses carry their version, so they never change: kept across versions).
const SITE = 'bs-site-08e61216c3', EXT = 'bs-ext-1', GEN_V = '4e59dc4865', LANG_V = 'fd218e9e0d';
const FIRST = ['gen.js?v=' + GEN_V, 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'fonts/ibm-plex-sans-400.woff2', 'fonts/ibm-plex-sans-500.woff2', 'fonts/ibm-plex-sans-600.woff2', 'fonts/ibm-plex-sans-ext-400.woff2', 'fonts/ibm-plex-sans-ext-500.woff2', 'fonts/ibm-plex-sans-ext-600.woff2', 'fonts/jetbrains-mono-400.woff2', 'fonts/jetbrains-mono-600.woff2', 'fonts/jetbrains-mono-ext-400.woff2', 'fonts/jetbrains-mono-ext-600.woff2', 'fonts/monocraft.woff2'];
const HOME = new URL('./', location).pathname;   // the page: the folder's address, or index.html in it
const HOSTS = ['raw.githubusercontent.com', 'cdn.jsdelivr.net', 'unpkg.com'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    // the page of this version: a server still giving the previous one (GitHub's cache, a few minutes) fails the
    // install, and the browser tries again at the next visit
    const res = await fetch(new Request('./', { cache: 'reload' }));
    if (!res.ok || !(await res.clone().text()).includes('gen.js?v=' + GEN_V)) throw new Error('the page is not this version yet');
    const c = await caches.open(SITE);
    await c.put('./', res);
    await c.addAll(FIRST);
    await self.skipWaiting();
  })());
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
  if (r.mode === 'navigate') {   // the kept page at once (the one of this version), the internet only without it
    if (u.pathname !== HOME && u.pathname !== HOME + 'index.html') return;
    e.respondWith(caches.open(SITE).then(k => k.match('./')).then(m => m || fetch(r)));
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
