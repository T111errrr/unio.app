/**
 * Membuat gambar splash iOS (apple-touch-startup-image) dari layar pemuatan aplikasi itu sendiri:
 * memotret <Splash /> pada ukuran tiap iPhone (terang + gelap), hanya maskotnya (teks disembunyikan,
 * kedipan dihentikan), sehingga posisi dan warnanya persis sama dengan splash di dalam aplikasi.
 *
 * Pakai (server produksi/dev harus menyala):
 *   node scripts/generate-ios-splash.mjs [alamat, default http://localhost:3000]
 * Hasil: public/splash/iphone-<lebar>x<tinggi>-<dpr>x-<terang|gelap>.png
 * Daftar perangkat: lib/ios-splash-devices.json. Jalankan ulang bila tampilan splash/maskot berubah.
 */
import { chromium } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";

const base = process.argv[2] ?? "http://localhost:3000";
const outDir = path.resolve("public/splash");
const devices = JSON.parse(await readFile("lib/ios-splash-devices.json", "utf8"));
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "msedge" });
let count = 0;
for (const d of devices) {
  for (const scheme of ["light", "dark"]) {
    const context = await browser.newContext({
      viewport: { width: d.w, height: d.h },
      deviceScaleFactor: d.dpr,
      colorScheme: scheme,
    });
    const page = await context.newPage();
    await page.addInitScript((theme) => {
      try {
        localStorage.setItem("unio-theme", theme);
        sessionStorage.removeItem("unio-splash");
      } catch {
        /* abaikan */
      }
      document.addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style");
        style.textContent = ".splash-text{visibility:hidden!important}.splash-mark,.splash-eye{animation:none!important}.splash{transition:none!important}";
        document.head.appendChild(style);
      });
    }, scheme);
    await page.goto(`${base}/onboarding`);
    await page.locator(".splash-mark").waitFor({ state: "visible" });
    await page.waitForTimeout(120);
    const file = `iphone-${d.w}x${d.h}-${d.dpr}x-${scheme}.png`;
    await page.screenshot({ path: path.join(outDir, file) });
    await context.close();
    count++;
    console.log("dibuat:", file);
  }
}
await browser.close();
console.log(`\nSelesai: ${count} gambar di public/splash/`);
