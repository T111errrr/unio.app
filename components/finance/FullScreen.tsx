"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cx } from "@/lib/cx";
import { IconButton } from "@/components/ui/IconButton";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  right?: ReactNode;
  /**
   * Di desktop: `drawer` = panel kanan (Figma "Detail transaksi" 155:5517),
   * `page` = menutupi area utama di sebelah sidebar (Figma "Detail kantong" 154:4835, "Atur budget" 154:5170).
   */
  desktop?: "drawer" | "page";
  /** Mode halaman, ≥ 1024 px: header sendiri (kicker, judul besar, tombol aksi) menggantikan header mobile; isi memakai lebar penuh. */
  desktopHeader?: ReactNode;
  children: ReactNode;
};

/** Layar penuh di mobile (judul di tengah, slot kiri/kanan 44 px); drawer kanan atau halaman di desktop. */
export function FullScreen({ open, onClose, title, right, desktop = "page", desktopHeader, children }: Props) {
  const tc = useTranslations("common");
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const drawer = desktop === "drawer";
  const ownHeader = !!desktopHeader && !drawer;
  return (
    <dialog
      ref={ref}
      onClose={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onClick={(event) => {
        // Drawer: klik di area gelap menutup.
        if (drawer && event.target === event.currentTarget) onClose();
      }}
      aria-label={title}
      className={cx(
        "motion-push fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-background p-0 text-ink",
        !drawer && "motion-push-page",
        drawer
          ? "md:inset-y-0 md:right-0 md:left-auto md:w-104 md:rounded-l-(--radius-card) md:bg-surface"
          : "md:left-18 md:w-auto xl:left-62 md:backdrop:bg-transparent",
      )}
    >
      <div className="flex h-full flex-col">
        {desktopHeader && !drawer && <div className="hidden px-10 pt-9 pb-4 lg:block">{desktopHeader}</div>}
        <header className={cx("grid grid-cols-[44px_1fr_44px] items-center gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2", drawer && "md:flex md:px-7 md:pt-7", ownHeader && "lg:hidden")}>
          <IconButton icon="chevron-left" label={tc("back")} onClick={onClose} className={cx("size-11", drawer && "md:hidden")} />
          <h2 className={cx("t-headline truncate text-center", drawer && "md:flex-1 md:text-left")}>{title}</h2>
          <div className="flex items-center justify-center gap-2">
            {right}
            {drawer && (
              <>
                <kbd className="t-caption-1 hidden rounded-(--radius-s) bg-field px-1.5 py-0.5 font-sans text-ink-secondary md:inline">Esc</kbd>
                <div className="hidden md:block"><IconButton icon="close" label={tc("close")} onClick={onClose} className="size-11" /></div>
              </>
            )}
          </div>
        </header>
        <div
          className={cx(
            "flex flex-1 flex-col gap-4 overflow-y-auto px-4 pt-2 pb-[max(2rem,env(safe-area-inset-bottom))]",
            drawer ? "md:px-7" : cx("md:mx-auto md:w-full md:max-w-3xl md:px-10 md:pt-4", ownHeader && "lg:max-w-none lg:px-0 lg:pt-0"),
          )}
        >
          {children}
        </div>
      </div>
    </dialog>
  );
}
