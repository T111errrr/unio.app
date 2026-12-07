/*
 * Service worker Unio (ditulis sendiri, tanpa dependensi).
 * Tujuan: buka cepat di kunjungan berikutnya + tetap bisa dibuka tanpa sinyal.
 *
 *  - /_next/static, ikon, gambar splash : cache-first (nama berkas ber-hash, isinya tidak berubah)
 *  - halaman (HTML)                     : tampilkan salinan tersimpan dulu, perbarui diam-diam (stale-while-revalidate)
 *  - data RSC Next (pindah halaman)     : jaringan dulu (maks. 2,5 dtk), cadangan salinan tersimpan
 *  - tanpa sinyal & halaman belum ada   : /offline.html
 *
 * Mengubah cara kerja ini? Naikkan VERSION supaya cache lama dibuang.
 */
const VERSION = "v1";
const STATIC_CACHE = `unio-static-${VERSION}`;
const PAGES_CACHE = `unio-pages-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const MAX_STATIC_ENTRIES = 400;

/** Halaman yang disimpan saat pemasangan, beserta semua berkas statis yang dirujuknya. */
const WARM_ROUTES = [
  "/today", "/inbox", "/tasks", "/finance", "/notes", "/recap", "/settings", "/settings/appearance",
  "/welcome", "/login", "/signup", "/forgot-password", "/onboarding",
  "/en/today", "/en/inbox", "/en/tasks", "/en/finance", "/en/notes", "/en/recap", "/en/settings",
];
const CORE_FILES = [OFFLINE_URL, "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const statics = await caches.open(STATIC_CACHE);
      const pages = await caches.open(PAGES_CACHE);
      await Promise.all(CORE_FILES.map((u) => statics.add(u).catch(() => undefined)));

      const assets = new Set();
      await Promise.all(
        WARM_ROUTES.map(async (route) => {
          try {
            const res = await fetch(route, { credentials: "same-origin" });
            if (!res.ok || res.redirected) return; // redirect (mis. belum login) tidak disimpan
            const html = await res.clone().text();
            await pages.put(route, res);
            for (const m of html.matchAll(/\/_next\/static\/[^"'\\\s)<>]+?\.(?:js|css|woff2?)/g)) assets.add(m[0]);
          } catch {
            /* tanpa sinyal saat memasang: lewati */
          }
        }),
      );
      await Promise.all(
        [...assets].map(async (u) => {
          try {
            const res = await fetch(u);
            if (res.ok) await statics.put(u, res);
          } catch {
            /* lewati */
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([STATIC_CACHE, PAGES_CACHE]);
      for (const key of await caches.keys()) {
        if (key.startsWith("unio-") && !keep.has(key)) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) {
    await cache.put(request, res.clone());
    trim(STATIC_CACHE, MAX_STATIC_ENTRIES);
  }
  return res;
}

async function pageStaleWhileRevalidate(request, event) {
  const cache = await caches.open(PAGES_CACHE);
  const path = new URL(request.url).pathname;
  const hit = await cache.match(path);
  const update = fetch(request)
    .then(async (res) => {
      const isHtml = (res.headers.get("content-type") || "").includes("text/html");
      if (res.ok && !res.redirected && isHtml) await cache.put(path, res.clone());
      return res;
    })
    .catch(() => null);
  if (hit) {
    event.waitUntil(update);
    return hit;
  }
  const net = await update;
  if (net) return net;
  return (await caches.match(OFFLINE_URL)) || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
}

async function rscNetworkFirst(request) {
  const cache = await caches.open(PAGES_CACHE);
  const key = request.url;
  try {
    const res = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 2500)),
    ]);
    if (res.ok) await cache.put(key, res.clone());
    return res;
  } catch {
    const hit = await cache.match(key);
    if (hit) return hit;
    throw new Error("offline");
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const p = url.pathname;
  if (p.startsWith("/api/") || p === "/sw.js" || p.startsWith("/_next/image")) return;

  if (p.startsWith("/_next/static/") || p.startsWith("/icons/") || p.startsWith("/splash/")) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(pageStaleWhileRevalidate(request, event));
    return;
  }
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    event.respondWith(rscNetworkFirst(request));
  }
});
