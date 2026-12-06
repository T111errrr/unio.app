"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";

/**
 * Memasang komponen berat (sheet, modal, editor) hanya setelah pertama kali dibutuhkan, bukan saat halaman dibuka.
 * Pasangkan dengan `next/dynamic` pada komponen anaknya. `preload` memanaskan kodenya saat browser sedang
 * menganggur (±1,5 dtk setelah halaman tampil), jadi buka pertama kali tetap terasa instan.
 * Setelah terpasang, komponen tetap ada supaya animasi tutup dan state-nya utuh.
 */
export function OnDemand({ when, preload, children }: { when: boolean; preload?: () => Promise<unknown>; children: ReactNode }) {
  const [seen, setSeen] = useState(when);
  useEffect(() => {
    if (when) setSeen(true);
  }, [when]);
  useEffect(() => {
    if (!preload) return;
    const run = () => void preload().catch(() => undefined);
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(run, { timeout: 4000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(run, 2000);
    return () => window.clearTimeout(id);
  }, [preload]);
  return seen || when ? <Suspense fallback={null}>{children}</Suspense> : null;
}
