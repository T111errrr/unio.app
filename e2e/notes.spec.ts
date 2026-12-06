import { test, expect, DESKTOP, MOBILE } from "./fixtures";

test.describe("Catatan (desktop)", () => {
  test.use({ viewport: DESKTOP });

  test.beforeEach(async ({ page }) => {
    await page.goto("/notes");
    await expect(page.getByRole("button", { name: /Ide fitur Unio/ })).toBeVisible();
  });

  const editor = (page: import("@playwright/test").Page) => page.locator("dialog[open]");

  test("editor langsung terbuka di panel kanan dan pindah catatan memuat isinya", async ({ page }) => {
    await expect(editor(page).getByRole("textbox").first()).toBeVisible();
    await page.locator("main").getByRole("button", { name: /Notulen meeting klien/ }).click();
    await expect(editor(page).getByRole("textbox").first()).toHaveValue(/Notulen/);
  });

  test("ketikan tersimpan otomatis dan tetap ada setelah pindah catatan", async ({ page }) => {
    await page.locator("main").getByRole("button", { name: /Notulen meeting klien/ }).click();
    await editor(page).getByRole("textbox").first().fill("Notulen UBAH");
    await editor(page).locator("textarea").fill("Isi baru dari uji");
    await expect(page.locator("main").getByRole("button", { name: /Notulen UBAH/ })).toBeVisible();

    await page.locator("main").getByRole("button", { name: /Ide fitur Unio/ }).click();
    await page.locator("main").getByRole("button", { name: /Notulen UBAH/ }).click();
    await expect(editor(page).locator("textarea")).toHaveValue("Isi baru dari uji");
  });

  test("sematkan catatan mengubah label tombol", async ({ page }) => {
    await page.locator("main").getByRole("button", { name: /Notulen meeting klien/ }).click();
    await editor(page).getByRole("button", { name: "Sematkan" }).click();
    await expect(editor(page).getByRole("button", { name: "Lepas sematan" })).toBeVisible();
  });

  test("catatan baru, cari, hapus lalu Undo", async ({ page }) => {
    await page.locator("main").getByRole("button", { name: "Tulis catatan" }).click();
    await editor(page).getByRole("textbox").first().fill("Catatan uji baru");
    await editor(page).locator("textarea").fill("Isi catatan uji");
    await expect(page.locator("main").getByRole("button", { name: /Catatan uji baru/ })).toBeVisible();

    // pencarian
    await page.locator("main").getByPlaceholder("Cari catatan").fill("uji baru");
    await expect(page.locator("main").getByRole("button", { name: /Bacaan minggu ini/ })).toHaveCount(0);
    await expect(page.locator("main").getByRole("button", { name: /Catatan uji baru/ })).toBeVisible();
    await page.locator("main").getByPlaceholder("Cari catatan").fill("");

    // hapus lewat menu ⋯ → Undo
    await expect(page.locator("main").getByRole("button", { name: /Catatan uji baru/ })).toHaveCount(1);
    await page.locator("main").getByRole("button", { name: /Catatan uji baru/ }).click();
    await editor(page).getByRole("button", { name: "Opsi lainnya" }).click();
    await page.getByRole("menuitem", { name: "Hapus catatan" }).click();
    await expect(page.getByText("Catatan dihapus")).toBeVisible();
    await expect(page.locator("main").getByRole("button", { name: /Catatan uji baru/ })).toHaveCount(0);
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(page.locator("main").getByRole("button", { name: /Catatan uji baru/ })).toBeVisible();
  });

  test("pindah folder lewat menu ⋯", async ({ page }) => {
    await page.locator("main").getByRole("button", { name: /Ide fitur Unio/ }).click();
    await editor(page).getByRole("button", { name: "Opsi lainnya" }).click();
    await page.getByRole("menuitemradio", { name: "Kantor" }).click();
    await page.locator("main").getByRole("button", { name: "Kantor", exact: true }).click();
    await expect(page.locator("main").getByRole("button", { name: /Ide fitur Unio/ })).toBeVisible();
  });
});

test.describe("Catatan (HP)", () => {
  test.use({ viewport: MOBILE });

  test("editor layar penuh terbuka dan tombol kembali menutupnya", async ({ page }) => {
    await page.goto("/notes");
    await page.getByRole("button", { name: /Notulen meeting klien/ }).click();
    await expect(page.locator("dialog[open] textarea")).toBeVisible();
    await page.locator("dialog[open]").getByRole("button", { name: "Kembali" }).click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });
});
