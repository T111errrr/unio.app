import { test, expect, DESKTOP, MOBILE } from "./fixtures";

/** Pembukaan aplikasi: layar pemuatan (Splash) lalu Intro (belum onboarding) atau Today (sudah). */
test.describe("Pembukaan pertama (belum onboarding)", () => {
  test.use({ viewport: MOBILE, onboarded: false, showSplash: true });

  test("tampil layar pemuatan Unio, lalu masuk ke Intro 1", async ({ page }) => {
    await page.goto("/");
    const splash = page.locator(".splash");
    await expect(splash).toBeVisible();
    await expect(splash).toContainText("Unio");
    await expect(splash).toContainText("One app for your everything.");
    await expect(page).toHaveURL(/\/onboarding/);
    await expect(page.getByText("Catat sekali jalan.")).toBeVisible();
    await expect(splash).toHaveCount(0); // sudah pudar dan dilepas
  });

  test("membuka halaman app langsung (mis. /today) diarahkan ke Intro", async ({ page }) => {
    await page.goto("/today");
    await expect(page).toHaveURL(/\/onboarding/);
    await expect(page.getByText("Catat sekali jalan.")).toBeVisible();
  });
});

test.describe("Pembukaan berikutnya (sudah onboarding)", () => {
  test.use({ viewport: DESKTOP, showSplash: true });

  test("splash lalu Today; tidak muncul lagi di sesi yang sama", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".splash")).toBeVisible();
    await expect(page).toHaveURL(/\/today/);
    await expect(page.locator(".splash")).toHaveCount(0);
    await expect(page.getByText("Hai, Jeff")).toBeVisible();

    // memuat ulang halaman lain di sesi yang sama: langsung tampil, tanpa splash
    await page.goto("/tasks");
    await expect(page.locator("html")).toHaveAttribute("data-splash", "off");
    await expect(page.locator(".splash")).toBeHidden();
    await expect(page.getByRole("button", { name: /Balas email vendor/ })).toBeVisible();
  });

  test("/?ulang=1 mengulang dari awal (Intro 1) dan menghapus status onboarding", async ({ page }) => {
    await page.goto("/?ulang=1");
    await expect(page).toHaveURL(/\/onboarding/);
    await expect(page.getByText("Catat sekali jalan.")).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("unio-onboarding"))).toBeNull();
  });
});

test.describe("Kurangi gerakan", () => {
  test.use({ viewport: MOBILE, showSplash: true });

  test("maskot splash tidak beranimasi", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("unio-reduce-motion", "1"));
    await page.goto("/");
    const mata = page.locator(".splash-eye").first();
    await expect(mata).toBeVisible();
    expect(await mata.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  });
});
