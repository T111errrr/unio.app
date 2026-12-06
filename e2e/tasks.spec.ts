import { test, expect, DESKTOP, MOBILE } from "./fixtures";

test.describe("Tugas (desktop)", () => {
  test.use({ viewport: DESKTOP });

  test.beforeEach(async ({ page }) => {
    await page.goto("/tasks");
    await expect(page.getByRole("button", { name: /Balas email vendor/ })).toBeVisible();
  });

  test("menyelesaikan tugas memindahkannya ke tab Selesai", async ({ page }) => {
    await page.getByRole("checkbox", { name: "Tandai selesai" }).first().click();
    await expect(page.getByRole("button", { name: /Balas email vendor/ })).toHaveCount(0);
    await page.locator("main").getByRole("button", { name: "Selesai", exact: true }).click();
    await expect(page.getByRole("button", { name: /Balas email vendor/ })).toBeVisible();
  });

  test("filter list Kantor menyembunyikan tugas Pribadi", async ({ page }) => {
    await page.locator("main").getByRole("button", { name: "Kantor", exact: true }).click();
    await expect(page.getByRole("button", { name: /Meeting mingguan tim/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Bayar paylater/ })).toHaveCount(0);
  });

  test("detail: ubah judul, prioritas, subtugas, duplikat, hapus + Undo", async ({ page }) => {
    await page.getByRole("button", { name: /Meeting mingguan tim/ }).click();
    const panel = page.locator("main aside");
    await expect(panel).toBeVisible();

    // judul tersimpan otomatis
    const title = panel.getByRole("textbox").first();
    await title.fill("Meeting UBAH");
    await expect(page.getByRole("button", { name: /Meeting UBAH/ })).toBeVisible();

    // prioritas
    const prio = panel.getByRole("switch");
    const before = await prio.getAttribute("aria-checked");
    await prio.click();
    await expect(prio).not.toHaveAttribute("aria-checked", before ?? "");

    // subtugas
    await panel.getByPlaceholder("Tambah subtugas").fill("Subtugas uji");
    await page.keyboard.press("Enter");
    await expect(panel.getByText("Subtugas uji")).toBeVisible();

    // duplikat lewat menu ⋯
    await panel.getByRole("button", { name: "Lainnya" }).click();
    await page.getByRole("menuitem", { name: "Duplikat" }).click();
    await expect(page.getByRole("button", { name: /Meeting UBAH \(salinan\)/ })).toBeVisible();

    // hapus salinan (panel kini menampilkan salinan) → konfirmasi → Undo
    await panel.getByRole("button", { name: "Lainnya" }).click();
    await page.getByRole("menuitem", { name: "Hapus" }).click();
    await expect(page.locator("dialog[open]")).toContainText("Hapus tugas ini?");
    await page.locator("dialog[open]").getByRole("button", { name: "Hapus", exact: true }).click();
    await expect(page.getByRole("button", { name: /Meeting UBAH \(salinan\)/ })).toHaveCount(0);
    await expect(page.getByText("Tugas dihapus")).toBeVisible();
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(page.getByRole("button", { name: /Meeting UBAH \(salinan\)/ })).toBeVisible();
  });

  test("Tugas baru membuka Catat cepat di tab Tugas dan menyimpan", async ({ page }) => {
    await page.getByRole("button", { name: "Tugas baru" }).click();
    const dialog = page.locator("dialog[open]");
    await expect(dialog.getByRole("button", { name: "Simpan tugas" })).toBeVisible();
    await dialog.getByRole("textbox").first().fill("Tugas dari uji otomatis");
    await dialog.getByRole("button", { name: "Simpan tugas" }).click();
    await expect(page.getByRole("button", { name: /Tugas dari uji otomatis/ })).toBeVisible();
  });

  test("Ctrl+N membuka Catat cepat dan Esc menutupnya", async ({ page }) => {
    await page.keyboard.press("Control+n");
    await expect(page.locator("dialog[open]")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });
});

test.describe("Tugas (HP)", () => {
  test.use({ viewport: MOBILE });

  test("ketuk tugas membuka sheet detail; Esc menutup", async ({ page }) => {
    await page.goto("/tasks");
    await page.getByRole("button", { name: /Kirim revisi deck klien/ }).click();
    await expect(page.locator("dialog[open]")).toContainText("Detail tugas");
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });

  test("menu ⋯ di detail: Duplikat membuat salinan", async ({ page }) => {
    await page.goto("/tasks");
    await page.getByRole("button", { name: /Meeting mingguan tim/ }).click();
    const dialog = page.locator("dialog[open]");
    await dialog.getByRole("button", { name: "Lainnya" }).click();
    await page.getByRole("menuitem", { name: "Duplikat" }).click();
    await expect(dialog.getByRole("textbox").first()).toHaveValue(/\(salinan\)/);
  });
});
