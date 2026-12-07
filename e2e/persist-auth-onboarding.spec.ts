import { test, expect, DESKTOP, MOBILE, viaSidebar, openCapture } from "./fixtures";

test.describe("Data tetap ada saat pindah halaman (desktop)", () => {
  test.use({ viewport: DESKTOP });

  test("pengeluaran dan catatan baru tidak hilang setelah pindah menu", async ({ page }) => {
    // hangatkan rute (server dev mengompilasi halaman saat pertama diminta)
    await page.request.get("/finance");
    await page.request.get("/notes");
    await page.goto("/today");

    await openCapture(page);
    let dialog = page.locator("dialog[open]");
    await dialog.getByRole("textbox").first().fill("bakso 33rb");
    await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(dialog).toHaveCount(0);

    await openCapture(page);
    dialog = page.locator("dialog[open]");
    await dialog.getByRole("button", { name: "Catatan", exact: true }).click();
    await dialog.locator("input, textarea").first().fill("Catatan persist uji");
    await dialog.getByRole("button", { name: "Simpan catatan" }).click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);

    await viaSidebar(page, "Keuangan");
    await expect(page.getByText(/bakso/i).first()).toBeVisible();
    await viaSidebar(page, "Catatan");
    await expect(page.getByText("Catatan persist uji").first()).toBeVisible();
    await viaSidebar(page, "Today");
    await expect(page.getByText(/bakso/i).first()).toBeVisible();
  });
});

test.describe("Masuk, Daftar, Lupa password", () => {
  test.use({ viewport: DESKTOP, onboarded: false });

  test("Masuk: validasi form kosong dan email tidak valid", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page.getByText(/wajib diisi/i).first()).toBeVisible();
    await page.getByLabel("Email").fill("bukan-email");
    await page.getByLabel("Password").fill("abc");
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page.getByText(/Format email|belum benar|Minimal 8/i).first()).toBeVisible();
  });

  test("Lupa password: pindah halaman lalu mengirim tautan", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: /Lupa password/ }).click();
    await expect(page).toHaveURL(/forgot-password/);
    await page.getByLabel("Email").fill("jeff@email.com");
    await page.getByRole("button", { name: "Kirim tautan" }).click();
    await expect(page.getByText(/Tautan terkirim|Cek emailmu|belum diatur/i).first()).toBeVisible();
  });

  test("Daftar: validasi form kosong lalu isian benar diproses tanpa error", async ({ page }) => {
    const galat: string[] = [];
    page.on("pageerror", (e) => galat.push(e.message));
    await page.goto("/signup");
    await page.getByRole("button", { name: "Daftar", exact: true }).click();
    await expect(page.getByText(/wajib diisi/i).first()).toBeVisible();
    await page.getByLabel("Nama").fill("Jeff");
    await page.getByLabel("Email").fill("jeff@email.com");
    await page.getByLabel("Password").fill("kataSandi123");
    await page.getByRole("button", { name: "Daftar", exact: true }).click();
    await expect(page.getByRole("button", { name: "Daftar", exact: true })).toBeVisible();
    expect(galat).toEqual([]);
  });
});

test.describe("Onboarding", () => {
  test.use({ viewport: DESKTOP, onboarded: false });

  test("alur lengkap sampai Today, lalu tidak diulang", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/onboarding/);
    await page.getByRole("button", { name: "Mulai", exact: true }).click();
    await page.getByRole("button", { name: "Lanjut", exact: true }).click();
    await page.getByRole("button", { name: "Mulai sekarang" }).click();
    await expect(page.getByRole("heading", { name: /Pasang Unio/ })).toBeVisible();
    await page.getByRole("button", { name: "Sudah, lanjut" }).click();
    await expect(page.getByRole("heading", { name: "Nyalakan notifikasi" })).toBeVisible();
    await page.getByRole("button", { name: "Nanti saja" }).click();
    await expect(page).toHaveURL(/\/today/);
    expect(await page.evaluate(() => localStorage.getItem("unio-onboarding"))).toBeTruthy();

    await page.goto("/");
    await expect(page).toHaveURL(/\/today/);
  });
});

test.describe("HP", () => {
  test.use({ viewport: MOBILE });

  test("tombol + membuka Catat cepat, simpan, dan tab bar berpindah halaman", async ({ page }) => {
    await page.goto("/today");
    await page.getByRole("navigation").locator("visible=true").getByRole("button", { name: "Catat cepat" }).click();
    const dialog = page.locator("dialog[open]");
    await dialog.getByRole("textbox").first().fill("kopi 30rb");
    await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(page.getByText("Tersimpan")).toBeVisible();

    const tabbar = page.locator("nav.fixed");
    await tabbar.getByRole("link", { name: "Keuangan" }).click();
    await expect(page).toHaveURL(/\/finance/);
    await expect(page.getByText("Kopi").first()).toBeVisible();
    await tabbar.getByRole("link", { name: "Catatan" }).click();
    await expect(page).toHaveURL(/\/notes/);
    await tabbar.getByRole("link", { name: "Tugas" }).click();
    await expect(page).toHaveURL(/\/tasks/);
  });

  test("geser tugas ke kiri menampilkan aksi Hapus", async ({ page }) => {
    await page.goto("/tasks");
    const baris = page.getByRole("button", { name: /Balas email vendor/ });
    const box = (await baris.boundingBox())!;
    await page.mouse.move(box.x + box.width - 30, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 170, box.y + box.height / 2, { steps: 8 });
    await page.mouse.up();
    const hapus = page.getByRole("button", { name: "Hapus", exact: true }).first();
    await expect.poll(async () => (await hapus.boundingBox())?.x ?? 999).toBeLessThan(390);
  });
});
