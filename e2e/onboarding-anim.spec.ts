import { test, expect, MOBILE, DESKTOP } from "./fixtures";

/** Animasi Intro/onboarding: geser antar layar, muncul bergantian, ornamen muncul + melayang, dan "Kurangi gerakan". */
test.use({ onboarded: false });

const beda = (a: unknown[]) => new Set(a.map((v) => JSON.stringify(v))).size;

test.describe("Onboarding beranimasi (HP)", () => {
  test.use({ viewport: MOBILE });

  test("pindah layar maju: geser masuk dari kanan, bertahap", async ({ page }) => {
    await page.goto("/onboarding");
    await expect(page.getByText("Catat sekali jalan.")).toBeVisible();
    await page.waitForTimeout(1500); // biarkan animasi masuk pertama selesai

    const xs = await page.evaluate(async () => {
      const out: number[] = [];
      [...document.querySelectorAll("button")].find((b) => b.innerText.trim() === "Mulai")?.click();
      const t0 = performance.now();
      await new Promise<void>((res) => {
        const tick = () => {
          const el = document.querySelector("[data-onb-step]");
          if (el) out.push(Math.round(el.getBoundingClientRect().x));
          if (performance.now() - t0 < 900) requestAnimationFrame(tick);
          else res();
        };
        tick();
      });
      return out;
    });
    expect(Math.max(...xs)).toBeGreaterThan(10); // layar baru mulai dari sisi kanan
    expect(xs[xs.length - 1]).toBeLessThanOrEqual(1); // lalu berhenti di posisi 0
    expect(beda(xs)).toBeGreaterThanOrEqual(5); // bertahap, bukan loncat
    await expect(page.getByText("Cukup bilang")).toBeVisible();
  });

  test("pindah layar mundur: geser dari kiri", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByRole("button", { name: "Mulai", exact: true }).click();
    await expect(page.getByText("Cukup bilang")).toBeVisible();
    await page.waitForTimeout(1200);

    const xs = await page.evaluate(async () => {
      const out: number[] = [];
      (document.querySelector("button[aria-label='Kembali']") as HTMLElement | null)?.click();
      const t0 = performance.now();
      await new Promise<void>((res) => {
        const tick = () => {
          const el = document.querySelector("[data-onb-step]");
          if (el) out.push(Math.round(el.getBoundingClientRect().x));
          if (performance.now() - t0 < 900) requestAnimationFrame(tick);
          else res();
        };
        tick();
      });
      return out;
    });
    expect(Math.min(...xs)).toBeLessThan(-10); // masuk dari kiri
    expect(xs[xs.length - 1]).toBeLessThanOrEqual(1);
  });

  test("teks muncul memudar bertahap; ornamen dan kartu punya animasi muncul + melayang", async ({ page }) => {
    // Pencatat dipasang sebelum skrip halaman jalan, supaya fade dari opacity 0 terekam utuh.
    await page.addInitScript(() => {
      const w = window as unknown as { __op: number[] };
      w.__op = [];
      const tick = () => {
        const h = document.querySelector("h1");
        if (h?.parentElement) w.__op.push(Math.round(+getComputedStyle(h.parentElement).opacity * 100) / 100);
        if (performance.now() < 6000) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.goto("/onboarding");
    await page.waitForTimeout(3500);
    const judul = await page.evaluate(() => (window as unknown as { __op: number[] }).__op);
    expect(judul[0]).toBeLessThan(1);
    expect(beda(judul)).toBeGreaterThanOrEqual(4);
    expect(judul[judul.length - 1]).toBe(1);
    expect(beda(judul)).toBeGreaterThanOrEqual(4);

    const nama = await page.locator(".onb-pop").first().evaluate((el) => getComputedStyle(el).animationName);
    expect(nama).toContain("unio-onb-pop");
    expect(nama).toContain("unio-onb-float");
    expect(await page.locator(".onb-pop").count()).toBeGreaterThanOrEqual(4);
  });

  test("seluruh alur tetap bisa dijalani dengan animasi (Intro → Pasang → Notifikasi → Today)", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByRole("button", { name: "Mulai", exact: true }).click();
    await page.getByRole("button", { name: "Lanjut", exact: true }).click();
    await page.getByRole("button", { name: "Mulai sekarang" }).click();
    await expect(page.getByRole("heading", { name: /Pasang Unio/ })).toBeVisible();
    await page.getByRole("button", { name: "Sudah, lanjut" }).click();
    await expect(page.getByRole("heading", { name: "Nyalakan notifikasi" })).toBeVisible();
    await page.getByRole("button", { name: "Nanti saja" }).click();
    await expect(page).toHaveURL(/\/today/);
  });
});

test.describe("Onboarding beranimasi (desktop)", () => {
  test.use({ viewport: DESKTOP });

  test("layar Pasang aplikasi (panel dua kolom) berpindah dengan geser dan ornamennya beranimasi", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByRole("button", { name: "Mulai", exact: true }).click();
    await page.getByRole("button", { name: "Lanjut", exact: true }).click();
    await page.getByRole("button", { name: "Mulai sekarang" }).click();
    await expect(page.getByRole("heading", { name: /Pasang Unio/ })).toBeVisible();
    expect(await page.locator(".onb-pop").count()).toBeGreaterThanOrEqual(2);
  });
});

test.describe("Kurangi gerakan", () => {
  test.use({ viewport: MOBILE });

  test("tanpa animasi muncul/melayang dan tanpa geser antar layar", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("unio-reduce-motion", "1"));
    await page.goto("/onboarding");
    await expect(page.getByText("Catat sekali jalan.")).toBeVisible();
    expect(await page.locator(".onb-pop").first().evaluate((el) => getComputedStyle(el).animationName)).toBe("none");

    const xs = await page.evaluate(async () => {
      const out: number[] = [];
      [...document.querySelectorAll("button")].find((b) => b.innerText.trim() === "Mulai")?.click();
      const t0 = performance.now();
      await new Promise<void>((res) => {
        const tick = () => {
          const el = document.querySelector("[data-onb-step]");
          if (el) out.push(Math.round(el.getBoundingClientRect().x));
          if (performance.now() - t0 < 600) requestAnimationFrame(tick);
          else res();
        };
        tick();
      });
      return out;
    });
    expect(beda(xs)).toBeLessThanOrEqual(2);
  });
});
