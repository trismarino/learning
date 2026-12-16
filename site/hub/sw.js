/* Subpath-safe Service Worker for Learning Hub PWA */
const CACHE_NAME = "learning-hub-v4";

function isImmutableMediaOrVendor(pathname) {
  return (
    pathname.includes("/audio/") ||
    pathname.includes("/media/concepts/") ||
    pathname.includes("/vendor/katex/") ||
    pathname.includes("/vendor/mathlive/")
  );
}

self.addEventListener("install", (event) => {
  const scopeUrl = self.registration.scope;
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll([
          scopeUrl,
          `${scopeUrl}hub/hub.css`,
          `${scopeUrl}hub/hub.js`,
          `${scopeUrl}hub/sync.js`,
          `${scopeUrl}manifest.webmanifest`,
        ])
      )
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (isImmutableMediaOrVendor(url.pathname)) {
    // Cache-first for MP3s, SVGs, KaTeX, MathLive fonts & JS
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) cache.put(req, fresh.clone());
          return fresh;
        } catch (err) {
          return hit || Response.error();
        }
      })
    );
    return;
  }

  // Network-first with cache fallback for HTML, JS, CSS, JSON
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok && fresh.type === "basic") {
          cache.put(req, fresh.clone());
        }
        return fresh;
      } catch (_) {
        const cached = await cache.match(req);
        if (cached) return cached;
        if (req.mode === "navigate") {
          return (await cache.match(self.registration.scope)) || Response.error();
        }
        return Response.error();
      }
    })
  );
});
