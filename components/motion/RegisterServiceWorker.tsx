"use client";

import { useEffect } from "react";

/**
 * Mendaftarkan service worker (public/sw.js) setelah halaman selesai dimuat, supaya tidak berebut dengan muat awal.
 * Hanya di build produksi: di server dev, cache akan mengganggu hot reload.
 */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
