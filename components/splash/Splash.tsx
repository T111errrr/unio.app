"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cx } from "@/lib/cx";
import { isOnboardingFinished } from "@/lib/onboarding";
import { SPLASH_KEY, SPLASH_MIN_MS } from "@/lib/splash";

const APP_PATHS = ["/today", "/inbox", "/tasks", "/finance", "/notes", "/recap", "/settings"];

/**
 * Layar pemuatan saat aplikasi dibuka + penentu halaman awal:
 * - alamat "/"                          → Intro (belum onboarding) atau Today (sudah)
 * - halaman app dibuka langsung, belum onboarding → Intro
 * Overlay ada di HTML dari server, jadi yang tampil pertama kali selalu splash (bukan isi halaman yang lalu berganti).
 * Sekali per sesi: setelah itu atribut data-splash="off" (diset skrip awal) menyembunyikannya tanpa kedip.
 */
export function Splash() {
  const t = useTranslations("app");
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<"show" | "leaving" | "gone">("show");
  const routed = useRef(false);

  // Tentukan halaman awal (sekali).
  useEffect(() => {
    if (routed.current) return;
    routed.current = true;
    const onboarded = isOnboardingFinished();
    const inApp = APP_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
    if (pathname === "/") router.replace(onboarded ? "/today" : "/onboarding");
    else if (inApp && !onboarded) router.replace("/onboarding");
  }, [pathname, router]);

  // Tahan splash minimal sebentar (hanya pembukaan pertama sesi), lalu pudar.
  useEffect(() => {
    let seen = false;
    try {
      seen = !!sessionStorage.getItem(SPLASH_KEY);
    } catch {
      /* penyimpanan tidak tersedia: anggap belum */
    }
    if (seen) {
      setPhase("gone");
      return;
    }
    const leave = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SPLASH_KEY, "1");
      } catch {
        /* abaikan */
      }
      setPhase("leaving");
    }, SPLASH_MIN_MS);
    return () => window.clearTimeout(leave);
  }, []);

  useEffect(() => {
    if (phase !== "leaving") return;
    const gone = window.setTimeout(() => setPhase("gone"), 450);
    return () => window.clearTimeout(gone);
  }, [phase]);

  if (phase === "gone") return null;

  return (
    <div
      role="status"
      aria-label={t("name")}
      className={cx(
        "splash fixed inset-0 z-100 flex flex-col items-center justify-center gap-8 bg-background text-ink",
        "transition-opacity duration-(--duration-close) ease-(--ease-close)",
        phase === "leaving" && "pointer-events-none opacity-0",
      )}
    >
      <div aria-hidden="true" className="splash-mark flex h-20 w-36 items-center justify-center gap-7 rounded-(--radius-full) bg-card-dark shadow-(--shadow-card-elevated)">
        <span className="splash-eye h-8 w-3 rounded-(--radius-full) bg-on-card-dark" />
        <span className="splash-eye h-8 w-3 rounded-(--radius-full) bg-on-card-dark" />
      </div>
      <div className="splash-text flex flex-col items-center gap-1 text-center">
        <p className="t-title-2">{t("name")}</p>
        <p className="t-accent-serif-sm text-ink-secondary">{t("tagline")}</p>
      </div>
    </div>
  );
}
