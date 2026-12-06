import { defineConfig } from "@playwright/test";

const PORT = process.env.PORT ?? "3000";
const CI = !!process.env.CI;

/**
 * Uji end-to-end (alur nyata di browser). Jalankan: `npm run test:e2e`.
 * - Memakai server dev yang sudah menyala di localhost:3000 bila ada; kalau belum, menyalakannya sendiri.
 * - Browser: Microsoft Edge yang sudah terpasang (tanpa unduhan). Di komputer lain: PW_CHANNEL=chrome.
 * - Satu pekerja saja: server dev menyimpan data contoh di memori dan kompilasi memakai RAM.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: CI ? 1 : 0,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.PW_CHANNEL ?? "msedge",
    trace: "retain-on-failure",
    locale: "id-ID",
  },
  webServer: {
    // Di CI: build produksi lalu `next start` (lebih stabil dan cepat dari server dev). Lokal: server dev.
    command: CI ? "npm run build && npm run start" : "npm run dev",
    url: `http://localhost:${PORT}/today`,
    reuseExistingServer: !CI,
    timeout: 240_000,
  },
});
