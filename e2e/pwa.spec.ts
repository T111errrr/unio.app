import { test, expect, MOBILE } from "./fixtures";
import devices from "../lib/ios-splash-devices.json";

/**
 * PWA: gambar splash iOS, manifest, dan service worker (cache + offline).
 * Service worker hanya aktif di build produksi, jadi uji ini jalan di CI (build + start) atau lokal dengan
 * `E2E_PROD=1` (server produksi sudah menyala): `E2E_PROD=1 npx playwright test e2e/pwa.spec.ts`
 */
const prod = !!process.env.CI || !!process.env.E2E_PROD;
test.skip(!prod, "Uji PWA butuh build produksi (CI, atau E2E_PROD=1 dengan `npm run start`).");
test.use({ viewport: MOBILE });

test("gambar splash iOS: semua perangkat × terang/gelap, ukuran piksel benar", async ({ page, request }) => {
  await page.goto("/today");
  const links = await page.locator('link[rel="apple-touch-startup-image"]').evaluateAll((els) =>
    els.map((el) => ({ href: el.getAttribute("href") ?? "", media: el.getAttribute("media") ?? "" })),
  );
  expect(links.length).toBe(devices.length * 2);
  expect(links.filter((l) => l.media.includes("prefers-color-scheme: dark")).length).toBe(devices.length);

  for (const l of links) {
    const m = l.media.match(/device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d)/);
    expect(m, l.media).not.toBeNull();
    const [w, h, dpr] = [Number(m![1]), Number(m![2]), Number(m![3])];
    const res = await request.get(l.href);
    expect(res.status(), l.href).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
    const png = await res.body();
    // IHDR PNG: lebar di byte 16–19, tinggi di byte 20–23
    expect(png.readUInt32BE(16), `lebar ${l.href}`).toBe(w * dpr);
    expect(png.readUInt32BE(20), `tinggi ${l.href}`).toBe(h * dpr);
  }
});

test("manifest: standalone dan warna latar sama dengan aplikasi", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  const manifest = await res.json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.background_color).toBe("#f4f4f4");
  expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
});

test("sw.js selalu dicek ulang ke server (tidak di-cache browser)", async ({ request }) => {
  const res = await request.get("/sw.js");
  expect(res.status()).toBe(200);
  expect(res.headers()["cache-control"]).toContain("no-cache");
});

test("service worker aktif dan menyimpan halaman + berkas statis", async ({ page }) => {
  await page.goto("/today");
  await page.evaluate(() => navigator.serviceWorker.ready);
  // pemasangan mengunduh semua halaman utama + berkas statisnya
  await expect
    .poll(async () => page.evaluate(async () => (await (await caches.open("unio-pages-v1")).keys()).length), { timeout: 60_000 })
    .toBeGreaterThanOrEqual(15);
  const statis = await page.evaluate(async () => (await (await caches.open("unio-static-v1")).keys()).length);
  expect(statis).toBeGreaterThan(20);
});

test("tanpa sinyal: halaman yang sudah tersimpan tetap terbuka, yang belum menampilkan halaman offline", async ({ page, context }) => {
  await page.goto("/today");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(async () => page.evaluate(async () => (await (await caches.open("unio-pages-v1")).keys()).length), { timeout: 60_000 })
    .toBeGreaterThanOrEqual(15);
  await page.reload(); // dari sini halaman dikendalikan service worker
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.goto("/tasks");
  await expect(page.getByRole("button", { name: /Balas email vendor/ })).toBeVisible(); // aplikasi penuh dari cache

  await page.goto("/dev/icons"); // tidak termasuk halaman yang disimpan
  await expect(page.getByText(/offline/i).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Coba lagi|Try again/ })).toBeVisible();

  await context.setOffline(false);
});
