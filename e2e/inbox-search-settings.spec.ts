import { test, expect, DESKTOP, MOBILE, viaSidebar, openCapture } from "./fixtures";
import type { Page } from "@playwright/test";

test.use({ viewport: DESKTOP });

/** Angka di samping menu Inbox pada sidebar penuh. */
async function inboxCount(page: Page) {
  const text = await page.locator("aside:visible nav").getByRole("link", { name: /Inbox/ }).first().innerText();
  return Number(text.replace(/\D/g, "") || 0);
}

test.describe("Inbox", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/inbox");
    await expect(page.getByText("Lengkapi entri")).toBeVisible();
  });

  test("lengkapi pengeluaran, lalu Undo", async ({ page }) => {
    const awal = await inboxCount(page);
    const panel = page.locator("main aside");
    await panel.getByRole("button", { name: "Cash", exact: true }).click();
    await panel.getByRole("button", { name: "Kopi", exact: true }).click();
    await panel.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect.poll(() => inboxCount(page)).toBe(awal - 1);
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect.poll(() => inboxCount(page)).toBe(awal);
  });

  test("entri tugas disimpan menjadi tugas di halaman Tugas", async ({ page }) => {
    await page.locator("main").getByRole("button", { name: /telepon bank besok/ }).click();
    await page.locator("main aside").getByRole("button", { name: "Simpan", exact: true }).click();
    await viaSidebar(page, "Tugas");
    await expect(page.getByRole("button", { name: /Telepon bank/ })).toBeVisible();
  });

  test("Hapus semua lalu Undo mengembalikan semua entri", async ({ page }) => {
    const awal = await inboxCount(page);
    await page.locator("main").getByRole("button", { name: "Hapus semua" }).click();
    await expect.poll(() => inboxCount(page)).toBe(0);
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect.poll(() => inboxCount(page)).toBe(awal);
  });
});

test.describe("Pencarian (Ctrl+K)", () => {
  test("mencari, tidak ada hasil, dan Esc menutup", async ({ page }) => {
    await page.goto("/today");
    await page.keyboard.press("Control+k");
    const dialog = page.locator("dialog[open]");
    await expect(dialog.getByRole("textbox")).toBeFocused();
    await dialog.getByRole("textbox").fill("listrik");
    await expect(dialog).toContainText("Bayar listrik");
    await dialog.getByRole("textbox").fill("zzzxyz");
    await expect(dialog).toContainText(/tidak ada|tidak ditemukan|belum ada/i);
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });
});

test.describe("Pengaturan", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/settings");
  });
  const sub = (page: Page, name: string) => page.locator("main aside nav").getByRole("button", { name, exact: true });

  test("tema Gelap/Terang dan Kurangi gerakan", async ({ page }) => {
    await sub(page, "Tampilan").click();
    await page.getByRole("radio", { name: "Gelap" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("radio", { name: "Terang" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("switch", { name: "Kurangi gerakan" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-reduce-motion", "true");
  });

  test("tema tersimpan setelah halaman dimuat ulang", async ({ page }) => {
    await sub(page, "Tampilan").click();
    await page.getByRole("radio", { name: "Gelap" }).click();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("toggle notifikasi berubah", async ({ page }) => {
    await sub(page, "Notifikasi").click();
    const toggle = page.locator("main").getByRole("switch").first();
    const before = await toggle.getAttribute("aria-checked");
    await toggle.click();
    await expect(toggle).not.toHaveAttribute("aria-checked", before ?? "");
  });

  test("Shortcuts & Siri: pasang, kirim tes, cabut key", async ({ page }) => {
    await sub(page, "Shortcuts & Siri").click();
    await page.locator("main").getByRole("button", { name: "Tambah", exact: true }).first().click();
    await expect(page.locator("main").getByText("Terpasang").first()).toBeVisible();
    await page.locator("main").getByRole("button", { name: "Kirim tes" }).click();
    await expect(page.locator("main").getByText(/Terhubung ·|Koneksi gagal/)).toBeVisible();

    const keyBefore = await page.locator("main code").innerText();
    await page.locator("main").getByRole("button", { name: /Cabut/ }).click();
    const dialog = page.locator("dialog[open]");
    await expect(dialog).toContainText("Cabut API key?");
    await dialog.getByRole("button", { name: /Cabut & buat ulang/ }).click();
    await expect(page.getByText("Key baru dibuat")).toBeVisible();
    await expect(page.locator("main code")).not.toHaveText(keyBefore);
  });

  test("Hapus akun terkunci sebelum mengetik HAPUS", async ({ page }) => {
    await sub(page, "Akun").click();
    const hapus = page.locator("main section").getByRole("button", { name: "Hapus akun" });
    await expect(hapus).toBeDisabled();
    await page.getByLabel(/Ketik HAPUS/).fill("HAPUS");
    await expect(hapus).toBeEnabled();
  });

  test("ganti bahasa ke English lalu kembali, dan diingat", async ({ page }) => {
    await sub(page, "Tampilan").click();
    await page.getByRole("button", { name: "English" }).click();
    await expect(page).toHaveURL(/\/en\/settings/);
    await expect(page.getByRole("heading", { name: "Settings" }).first()).toBeVisible();
    // buka alamat Indonesia → diarahkan kembali ke English karena pilihan diingat
    await page.goto("/today");
    await expect(page).toHaveURL(/\/en\/today/);
    await page.goto("/en/settings");
    await sub(page, "Appearance").click();
    await page.getByRole("button", { name: "Bahasa Indonesia" }).click();
    await expect(page).toHaveURL(/localhost:3000\/settings/);
  });
});

test.describe("Recap", () => {
  test("tab periode, navigasi periode, dan Ekspor CSV", async ({ page }) => {
    await page.goto("/recap");
    const main = page.locator("main");
    // Awal minggu data contoh baru 1–2 hari, jadi Recap mingguan bisa menampilkan "Data belum cukup" (aturan minimal 3 hari).
    await expect(main).toContainText(/Pemasukan|Data belum cukup/);
    await main.getByRole("button", { name: "Bulanan" }).click();
    await expect(main).toContainText(/Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember/);
    await main.getByRole("button", { name: "Harian" }).click();
    const label = main.locator("p.t-headline").first();
    const sebelum = await label.innerText();
    await main.getByRole("button", { name: /Sebelumnya/ }).click();
    await expect(label).not.toHaveText(sebelum);
    await main.getByRole("button", { name: "Ekspor CSV" }).click();
    await expect(page.locator("dialog[open]")).toContainText(/Ekspor|Unduh/);
  });
});

test("Catat cepat: 'kopi 25rb' terbaca dan tersimpan", async ({ page }) => {
  await page.goto("/finance");
  await openCapture(page);
  const dialog = page.locator("dialog[open]");
  await dialog.getByRole("textbox").first().fill("kopi 25rb");
  await expect(dialog).toContainText("25.000");
  await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByText("Tersimpan")).toBeVisible();
});

test.describe("Inbox mobile: tombol ⋯", () => {
  test.use({ viewport: MOBILE });

  test("Hapus semua dari menu ⋯, lalu Undo", async ({ page }) => {
    await page.goto("/inbox");
    await expect(page.getByText("Lengkapi entri").or(page.getByRole("heading", { name: "Inbox" }))).toBeVisible();
    await page.getByRole("button", { name: "Opsi lainnya" }).click();
    await page.getByRole("menuitem", { name: "Hapus semua" }).click();
    await expect(page.getByText("Inbox bersih")).toBeVisible();
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(page.getByText("Inbox bersih")).toBeHidden();
  });
});
