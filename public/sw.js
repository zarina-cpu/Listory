// Offline support: static files and the page shell from cache, list data from the last successful answer.
const SHELL = "listory-shell-v10";
const DATA = "listory-data-v2"; // same name in src/lib/api-client.ts

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n !== SHELL && n !== DATA).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request, cacheName, key) {
  try {
    const res = await fetch(request);
    if (res.ok && !res.redirected) {
      const copy = res.clone();
      caches.open(cacheName).then((c) => c.put(key, copy));
    }
    return res;
  } catch (err) {
    const hit = await (await caches.open(cacheName)).match(key);
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    e.respondWith(
      caches.open(SHELL).then(async (c) => {
        const hit = await c.match(request);
        if (hit) return hit;
        const res = await fetch(request);
        if (res.ok) c.put(request, res.clone());
        return res;
      }),
    );
  } else if (request.mode === "navigate" && url.pathname === "/") {
    // Every list opens on "/", so one stored page is enough
    e.respondWith(networkFirst(request, SHELL, "/"));
  } else if (/^\/api\/lists(\/[\w-]+)?$/.test(url.pathname)) {
    // Only list contents. Passwords (/api/items/…/secret), images and auth never reach the cache.
    e.respondWith(networkFirst(request, DATA, url.pathname));
  }
});
