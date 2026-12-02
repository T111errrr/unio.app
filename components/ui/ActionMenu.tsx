"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { Icon, type IconName } from "./Icon";
import { IconButton } from "./IconButton";

export type ActionMenuItem = {
  icon: IconName;
  label: string;
  onSelect: () => void;
  destructive?: boolean;
};

type Props = {
  /** Nama tombol "⋯" untuk pembaca layar. */
  label: string;
  items: ActionMenuItem[];
  className?: string;
};

/**
 * Tombol "⋯" yang membuka daftar aksi kecil (mis. Duplikat, Hapus).
 * Esc menutup daftar dulu (bukan sheet di belakangnya); klik di luar juga menutup.
 */
export function ActionMenu({ label, items, className }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  return (
    <div ref={root} className={cx("relative", className)}>
      <IconButton
        icon="more"
        label={label}
        className="size-11"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
      />
      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute top-full right-0 z-50 mt-2 flex min-w-48 flex-col rounded-(--radius-card-inner) border border-border bg-surface p-1 shadow-(--shadow-large)"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
              className={cx(
                "t-body flex min-h-11 items-center gap-3 rounded-(--radius-m) px-3 text-left transition-colors duration-(--duration-fade) hover:bg-field",
                item.destructive ? "text-destructive" : "text-ink",
              )}
            >
              <Icon name={item.icon} size="small" />
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
