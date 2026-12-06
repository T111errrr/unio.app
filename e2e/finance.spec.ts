import { test, expect, DESKTOP } from "./fixtures";

test.describe("Keuangan (desktop)", () => {
  test.use({ viewport: DESKTOP });

  test.beforeEach(async ({ page }) => {
    await page.goto("/finance");
    await expect(page.getByText("Budget bulanan").first()).toBeVisible();
  });

  const pocket = (page: import("@playwright/test").Page, name: string) =>
    page.locator("main button").filter({ hasText: name }).filter({ hasText: "Rp" }).first();

  test("filter transaksi Keluar / Masuk / Semua", async ({ page }) => {
    const main = page.locator("main");
    await main.getByRole("button", { name: "Keluar", exact: true }).click();
    await expect(page.getByRole("button", { name: /Freelance logo/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Makan siang/ })).toBeVisible();
    await main.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page.getByRole("button", { name: /Freelance logo/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Makan siang/ })).toHaveCount(0);
    await main.getByRole("button", { name: "Semua", exact: true }).click();
    await expect(page.getByRole("button", { name: /Makan siang/ })).toBeVisible();
  });

  test("transfer mengubah saldo dua kantong dan bisa di-Undo", async ({ page }) => {
    const jago = await pocket(page, "Bank Jago").textContent();
    const superbank = await pocket(page, "Superbank").textContent();

    await page.locator("main header").getByRole("button", { name: "Transfer", exact: true }).click();
    const dialog = page.locator("dialog[open]");
    await expect(dialog).toContainText("Transfer antar kantong");
    // tujuan bawaan = Cash; ketuk baris "Ke" sekali untuk memilih Superbank
    await dialog.getByRole("button", { name: /^Ke / }).click();
    await expect(dialog.getByRole("button", { name: /^Ke Superbank/ })).toBeVisible();
    await dialog.locator("input[placeholder='0']").fill("100000");
    await dialog.getByRole("button", { name: "Transfer", exact: true }).click();

    await expect(page.getByText("Transfer dicatat")).toBeVisible();
    await expect(pocket(page, "Bank Jago")).not.toHaveText(jago ?? "");
    await expect(pocket(page, "Superbank")).not.toHaveText(superbank ?? "");

    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(pocket(page, "Bank Jago")).toHaveText(jago ?? "");
    await expect(pocket(page, "Superbank")).toHaveText(superbank ?? "");
  });

  test("tambah kantong baru", async ({ page }) => {
    await page.locator("main").getByRole("button", { name: "Tambah kantong" }).first().click();
    const dialog = page.locator("dialog[open]");
    await dialog.getByLabel("Nama kantong").fill("Dompet uji");
    await dialog.getByLabel("Saldo saat ini").fill("50000");
    await dialog.getByRole("button", { name: "Simpan kantong" }).click();
    await expect(page.locator("main").getByText("Dompet uji")).toBeVisible();
  });

  test("detail transaksi: buka, edit nama, Esc menutup", async ({ page }) => {
    await page.getByRole("button", { name: /Makan siang/ }).first().click();
    const drawer = page.locator("dialog[open]").first();
    await expect(drawer).toContainText("Detail transaksi");
    await expect(drawer).toContainText("60.000");

    await drawer.getByRole("button", { name: "Edit", exact: true }).click();
    const edit = page.locator("dialog[open]").last();
    await edit.getByLabel("Nama transaksi").fill("Makan siang EDIT");
    await edit.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(page.locator("dialog[open]").first()).toContainText("Makan siang EDIT");

    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Makan siang EDIT/ })).toBeVisible();
  });

  test("hapus transaksi lalu Undo mengembalikan", async ({ page }) => {
    await page.getByRole("button", { name: /Makan siang/ }).first().click();
    await page.locator("dialog[open]").getByRole("button", { name: "Hapus", exact: true }).click();
    await expect(page.getByText("Transaksi dihapus")).toBeVisible();
    await expect(page.getByRole("button", { name: /Makan siang/ })).toHaveCount(0);
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(page.getByRole("button", { name: /Makan siang/ })).toBeVisible();
  });

  test("Atur budget: ubah budget bulanan, tambah kata kunci dan kategori", async ({ page }) => {
    await page.locator("main").getByRole("button", { name: "Lihat detail" }).click();
    const budget = page.locator("dialog[open]").first();
    await expect(budget).toContainText("Atur budget");

    // budget bulanan (sheet di dalam halaman; halaman induk tidak boleh ikut tertutup)
    await budget.getByRole("button", { name: "Ubah budget bulanan" }).click();
    const sheet = page.locator("dialog[open]").last();
    await sheet.locator("input").first().fill("9000000");
    await sheet.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(budget).toBeVisible();
    await expect(budget).toContainText("9.000.000");

    // kata kunci
    await budget.getByRole("button", { name: "+ Kata" }).first().click();
    await page.keyboard.type("espresso");
    await page.keyboard.press("Enter");
    await expect(budget).toContainText("espresso");

    // kategori baru
    await budget.getByRole("button", { name: "Kategori baru" }).click();
    const cat = page.locator("dialog[open]").last();
    await cat.getByLabel("Nama", { exact: true }).fill("Hiburan");
    await cat.locator("input").nth(1).fill("300000");
    await cat.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(budget).toContainText("Hiburan");
  });

  test("detail kantong dan Paylater terbuka sebagai halaman", async ({ page }) => {
    await pocket(page, "Bank Jago").click();
    await expect(page.locator("dialog[open]")).toContainText("Riwayat");
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await pocket(page, "Paylater").click();
    await expect(page.locator("dialog[open]")).toContainText("Jadwal tagihan");
  });
});
