import { test, expect, MOBILE } from "./fixtures";
import type { Page } from "@playwright/test";

/**
 * Kelancaran sentuhan (INP): lama dari ketukan sampai layar berubah. Batas "bagus" Google = 200 ms.
 * Hanya bermakna di build produksi (dev lambat), jadi jalan di CI atau dengan E2E_PROD=1.
 * CPU ditahan 4x lebih lambat supaya mendekati HP kelas menengah. Batas di sini 300 ms agar tidak rapuh.
 */
const prod = !!process.env.CI || !!process.env.E2E_PROD;
test.skip(!prod, "Ukur INP butuh build produksi (CI, atau E2E_PROD=1 dengan `npm run start`).");
test.use({ viewport: MOBILE });

async function startMeasuring(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.evaluate(() => {
    const w = window as unknown as { __inp: number[] };
    w.__inp = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEventTiming & { interactionId?: number })[]) if (e.interactionId) w.__inp.push(e.duration);
    }).observe({ type: "event", buffered: false, durationThreshold: 16 } as PerformanceObserverInit);
  });
  return async () => Math.max(0, ...(await page.evaluate(() => (window as unknown as { __inp: number[] }).__inp)));
}

test("ketukan di Today, Tugas, dan sheet tangkap terasa instan (INP < 300 ms)", async ({ page }) => {
  await page.goto("/today");
  await page.evaluate(() => navigator.serviceWorker.ready);
  const worst = await startMeasuring(page);

  const tabs = page.getByRole("navigation").last();
  await tabs.getByRole("link", { name: /Tugas/ }).first().click();
  await expect(page).toHaveURL(/\/tasks/);
  await page.getByRole("button", { name: /Balas email vendor/ }).first().click();
  await page.keyboard.press("Escape");

  await tabs.getByRole("link", { name: /Keuangan/ }).first().click();
  await expect(page).toHaveURL(/\/finance/);
  await tabs.getByRole("link", { name: /Today|Hari/ }).first().click();
  await expect(page).toHaveURL(/\/today/);
  await page.waitForTimeout(500);

  const inp = await worst();
  console.log(`INP terburuk: ${Math.round(inp)} ms`);
  expect(inp).toBeLessThan(300);
});
