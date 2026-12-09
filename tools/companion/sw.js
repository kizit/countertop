// Keeps the phone page opening when the phone can't reach Countertop: the page and its icons are kept on the phone,
// and the page is always fetched fresh first when it can be. Lists, events and people are kept by the page itself.
const CACHE = "countertop-companion-__VERSION__";
const SHELL = ["/companion", "/companion/icon-192.png", "/companion/icon-180.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("countertop-companion-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname === "/companion" || u.pathname === "/companion/") {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put("/companion", copy)); } return res; })
      .catch(() => caches.match("/companion").then(m => m || Response.error())));
  } else if (/^\/companion\/icon-\d+\.png$/.test(u.pathname)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r)));
  }
});
