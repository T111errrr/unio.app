import { test, expect, DESKTOP, TABLET, MOBILE } from "./fixtures";

/**
 * Sapuan: semua halaman di tiga lebar layar harus terbuka tanpa error konsol, tanpa layar error Next.js,
 * tidak kosong, dan tanpa geser horizontal.
 */
const HALAMAN = [
  "today", "inbox", "tasks", "finance", "notes", "recap", "settings", "settings/appearance",
  "today?state=empty", "today?state=error", "today?state=offline",
  "tasks?state=empty", "tasks?state=error", "tasks?state=offline",
  "finance?state=empty", "finance?state=error", "finance?state=offline",
  "notes?state=empty", "notes?state=error", "notes?state=offline",
  "inbox?state=empty", "inbox?state=error", "inbox?state=offline",
  "recap?state=empty", "recap?state=error",
  "login", "signup", "welcome", "forgot-password", "onboarding",
  "en/today", "en/tasks", "en/finance",
];

for (const [nama, viewport] of [["HP", MOBILE], ["tablet", TABLET], ["desktop", DESKTOP]] as const) {
  test.describe(`Sapuan halaman (${nama})`, () => {
    test.use({ viewport });
    for (const path of HALAMAN) {
      test(`/${path}`, async ({ page }) => {
        const masalah: string[] = [];
        page.on("console", (m) => {
          if ((m.type() === "error" || m.type() === "warning") && !/favicon|DevTools|404/.test(m.text())) masalah.push(m.text().slice(0, 200));
        });
        page.on("pageerror", (e) => masalah.push(e.message.slice(0, 200)));
        await page.goto(`/${path}`);
        await expect(page.locator("body")).not.toHaveText(/^\s*$/);
        await page.waitForTimeout(500);
        const layarError = await page.evaluate(() => !!document.querySelector("nextjs-portal")?.shadowRoot?.querySelector("[data-nextjs-dialog]"));
        const meluber = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        expect(layarError, "layar error Next.js").toBe(false);
        expect(meluber, "geser horizontal").toBe(false);
        expect(masalah).toEqual([]);
      });
    }
  });
}
