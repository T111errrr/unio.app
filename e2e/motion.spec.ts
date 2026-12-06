import { test, expect, DESKTOP, MOBILE } from "./fixtures";
import type { Page } from "@playwright/test";

/**
 * Animasi: bukan sekadar "ada", tapi diukur — posisi elemen diambil tiap frame selama animasi berjalan.
 * `jalankan` menjalankan aksi di dalam halaman lalu langsung mengambil sampel, supaya tidak ada jeda.
 */
async function jalankan<T>(page: Page, aksi: () => void, ukur: () => T, ms = 900): Promise<T[]> {
  return page.evaluate(
    async ([a, u, total]) => {
      const act = new Function(`return (${a})`)();
      const fn = new Function(`return (${u})`)();
      const out: unknown[] = [];
      act();
      const t0 = performance.now();
      await new Promise<void>((res) => {
        const tick = () => {
          out.push(fn());
          if (performance.now() - t0 < (total as number)) requestAnimationFrame(tick);
          else res();
        };
        tick();
      });
      return out;
    },
    [aksi.toString(), ukur.toString(), ms] as const,
  ) as Promise<T[]>;
}
const beda = (a: unknown[]) => new Set(a.map((v) => JSON.stringify(v))).size;

test.describe("Animasi (HP)", () => {
  test.use({ viewport: MOBILE });

  test("pil tab bar meluncur bertahap antar tab", async ({ page }) => {
    await page.request.get("/tasks"); // hangatkan rute (server dev mengompilasi saat pertama diminta)
    await page.goto("/today");
    await page.waitForTimeout(800);
    const xs = await jalankan(
      page,
      () => ([...document.querySelectorAll("nav.fixed ul a")].find((a) => /Tugas/i.test(a.getAttribute("aria-label") || "")) as HTMLElement | undefined)?.click(),
      () => { const p = document.querySelector("nav.fixed ul a[aria-current] > span[aria-hidden]"); return p ? Math.round(p.getBoundingClientRect().x * 10) / 10 : -1; },
    );
    expect(beda(xs.filter((x) => x >= 0))).toBeGreaterThanOrEqual(6);
  });

  test("sheet naik dengan pegas (sedikit melewati titik akhir)", async ({ page }) => {
    await page.goto("/tasks");
    await page.getByRole("button", { name: /Kirim revisi deck klien/ }).waitFor();
    await page.waitForTimeout(1200);
    const ys = (
      await jalankan(
        page,
        () => ([...document.querySelectorAll("main button")].find((b) => (b as HTMLElement).innerText.includes("Kirim revisi deck klien")) as HTMLElement | undefined)?.click(),
        () => { const d = document.querySelector("dialog[open]"); return d ? Math.round(d.getBoundingClientRect().y) : null; },
        1000,
      )
    ).filter((v): v is number => v !== null);
    expect(beda(ys)).toBeGreaterThanOrEqual(4);
    expect(Math.min(...ys)).toBeLessThan(ys[ys.length - 1]! - 1);
  });

  test("layar penuh (Detail transaksi) meluncur dari kanan", async ({ page }) => {
    await page.goto("/finance");
    await page.getByRole("button", { name: /Makan siang/ }).first().waitFor();
    await page.waitForTimeout(1200);
    const xs = (
      await jalankan(
        page,
        () => ([...document.querySelectorAll("main button")].find((b) => (b as HTMLElement).innerText.includes("Makan siang")) as HTMLElement | undefined)?.click(),
        () => { const d = document.querySelector("dialog[open]"); return d ? Math.round(d.getBoundingClientRect().x) : null; },
        1000,
      )
    ).filter((v): v is number => v !== null);
    expect(xs[0]).toBeGreaterThan(100);
    expect(xs[xs.length - 1]).toBeLessThanOrEqual(1);
    expect(beda(xs)).toBeGreaterThanOrEqual(6);
  });
});

test.describe("Animasi (desktop)", () => {
  test.use({ viewport: DESKTOP });

  test("penanda sidebar meluncur ke menu baru", async ({ page }) => {
    await page.request.get("/finance");
    await page.goto("/today");
    await page.waitForTimeout(800);
    const ys = await jalankan(
      page,
      () => ([...document.querySelectorAll("aside nav a")].filter((a) => (a as HTMLElement).offsetParent).find((a) => (a as HTMLElement).innerText.includes("Keuangan")) as HTMLElement | undefined)?.click(),
      () => {
        const a = [...document.querySelectorAll("aside nav a[aria-current]")].filter((x) => (x as HTMLElement).offsetParent)[0];
        const p = a?.querySelector(":scope > span[aria-hidden]");
        return p ? Math.round(p.getBoundingClientRect().y * 10) / 10 : -1;
      },
    );
    expect(beda(ys.filter((v) => v >= 0))).toBeGreaterThanOrEqual(5);
  });

  test("baris tugas yang diselesaikan mengecil bertahap lalu hilang", async ({ page }) => {
    await page.goto("/tasks");
    await page.getByRole("button", { name: /Balas email vendor/ }).waitFor();
    await page.waitForTimeout(1200);
    const hs = await jalankan(
      page,
      () => (document.querySelector("[role=checkbox]") as HTMLElement | null)?.click(),
      () => {
        const b = [...document.querySelectorAll("main button")].find((x) => (x as HTMLElement).innerText.includes("Balas email vendor"));
        if (!b) return 0;
        let e: HTMLElement | null = b as HTMLElement;
        while (e && !e.style.overflow) e = e.parentElement;
        return Math.round((e ?? (b as HTMLElement)).getBoundingClientRect().height);
      },
    );
    expect(beda(hs)).toBeGreaterThanOrEqual(4);
    expect(hs[hs.length - 1]).toBe(0);
  });

  test("toast memudar bertahap sebelum hilang", async ({ page }) => {
    await page.goto("/tasks");
    await page.getByRole("button", { name: /Balas email vendor/ }).waitFor();
    await page.waitForTimeout(1200);
    await page.locator("main button").filter({ hasText: /^Hapus$/ }).first().evaluate((el) => (el as HTMLElement).click());
    await page.locator("dialog[open]").getByRole("button", { name: "Hapus", exact: true }).click();
    const fr = await page.evaluate(async () => {
      const out: (number | null)[] = [];
      const t0 = performance.now();
      await new Promise<void>((res) => {
        const tick = () => {
          const t = [...document.querySelectorAll("[role=status]")].find((e) => /Tugas dihapus/.test((e as HTMLElement).innerText));
          const w = t?.parentElement;
          out.push(w ? Math.round(+getComputedStyle(w).opacity * 100) / 100 : null);
          if (performance.now() - t0 < 6000) setTimeout(tick, 40);
          else res();
        };
        tick();
      });
      return out;
    });
    const tampil = fr.filter((v): v is number => v !== null);
    expect(tampil.some((v) => v === 1)).toBe(true);
    expect(beda(tampil.slice(-14).filter((v) => v > 0 && v < 1))).toBeGreaterThanOrEqual(2);
    expect(fr[fr.length - 1]).toBeNull();
  });
});

test.describe("Kurangi gerakan", () => {
  test.use({ viewport: MOBILE });

  test("pil tab bar dan sheet langsung pindah tanpa animasi", async ({ page }) => {
    await page.request.get("/tasks");
    await page.addInitScript(() => localStorage.setItem("unio-reduce-motion", "1"));
    await page.goto("/today");
    await page.waitForTimeout(800);
    const xs = await jalankan(
      page,
      () => ([...document.querySelectorAll("nav.fixed ul a")].find((a) => /Tugas/i.test(a.getAttribute("aria-label") || "")) as HTMLElement | undefined)?.click(),
      () => { const p = document.querySelector("nav.fixed ul a[aria-current] > span[aria-hidden]"); return p ? Math.round(p.getBoundingClientRect().x * 10) / 10 : -1; },
      600,
    );
    expect(beda(xs.filter((x) => x >= 0))).toBeLessThanOrEqual(3);
  });
});
