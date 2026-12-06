import { defineConfig } from "@playwright/test";

const PORT = process.env.PORT ?? "3000";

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
    command: "npm run dev",
    url: `http://localhost:${PORT}/today`,
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
