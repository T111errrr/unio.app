import { test as base, expect, type Page } from "@playwright/test";

export const DESKTOP = { width: 1440, height: 900 };
export const TABLET = { width: 768, height: 900 };
export const MOBILE = { width: 390, height: 844 };

/**
 * `test` bawaan + browser yang sudah "selesai onboarding" dan bertema terang.
 * Matikan dengan `test.use({ onboarded: false })`.
 */
export const test = base.extend<{ onboarded: boolean; showSplash: boolean }>({
  onboarded: [true, { option: true }],
  // Splash (layar pemuatan) dilewati secara default supaya uji lain tidak menunggu; nyalakan dengan test.use({ showSplash: true }).
  showSplash: [false, { option: true }],
  page: async ({ page, onboarded, showSplash }, use) => {
    await page.addInitScript(([done, splash]) => {
      try {
        // Hanya isi bila belum ada, supaya uji "tersimpan setelah muat ulang" tidak ditimpa.
        if (done && !localStorage.getItem("unio-onboarding")) localStorage.setItem("unio-onboarding", "done");
        if (!localStorage.getItem("unio-theme")) localStorage.setItem("unio-theme", "light");
        if (!splash) sessionStorage.setItem("unio-splash", "1");
      } catch {
        /* penyimpanan tidak tersedia */
      }
    }, [onboarded, showSplash] as const);
    await use(page);
  },
});

export { expect };

/** Pindah halaman lewat menu sidebar (tanpa memuat ulang, jadi data contoh tetap ada). */
export async function viaSidebar(page: Page, name: string) {
  await page.locator("aside:visible nav").getByRole("link", { name }).first().click();
}

/** Buka Catat cepat lewat Ctrl+N. */
export async function openCapture(page: Page) {
  await page.keyboard.press("Control+n");
  await expect(page.locator("dialog[open]")).toBeVisible();
}
