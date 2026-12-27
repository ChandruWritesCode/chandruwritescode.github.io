// Pages also serves unrelated projects at this origin. Only handle our shell.
const prefix = "chandru-os-shell-";
const version = prefix + "51c08fe5f9c76e4f";
const assets = [
  "/",
  "/manifest.webmanifest",
  "/icon.svg",
  "/icon-180.png",
  "/icon-192.png",
  "/icon-512.png",
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      await cache.addAll(
        assets.map(
          (path) =>
            new Request(new URL(path, self.location.origin), {
              cache: "reload",
            }),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(prefix) && name !== version)
          await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const r = event.request;
  const url = new URL(r.url);
  if (
    r.method !== "GET" ||
    r.headers.has("range") ||
    url.origin !== self.location.origin
  )
    return;
  const key = url.pathname === "/index.html" ? "/" : url.pathname;
  if (!assets.includes(key) || (key === "/" && r.mode !== "navigate")) return;
  event.respondWith(
    (async () => {
      const cached = async () => (await caches.open(version)).match(key);
      if (key !== "/") return (await cached().catch(() => null)) || fetch(r);
      // Prefer the current release. The versioned install keeps an offline copy.
      try {
        const response = await fetch(r);
        if (response.status < 500) return response;
        return (await cached().catch(() => null)) || response;
      } catch (error) {
        const fallback = await cached();
        if (fallback) return fallback;
        throw error;
      }
    })(),
  );
});
