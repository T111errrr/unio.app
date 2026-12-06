"use client";

import { useTranslations } from "next-intl";
import { AnimatePresence, m } from "motion/react";
import { Link, usePathname } from "@/i18n/navigation";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/lib/cx";
import { useSprings } from "@/components/motion/useSprings";
import { TAB_ITEMS, isActive } from "./nav-items";

type Props = { onCapture?: () => void };

/**
 * Tab bar melayang untuk mobile (< 768 px): pil 5 tab + tombol tangkap.
 * Penanda tab aktif meluncur antar tab (layoutId) dan labelnya membuka/menutup dengan pegas.
 */
export function TabBar({ onCapture }: Props) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { spring, press } = useSprings();

  return (
    <>
      {/* Figma: Bottom Fade — latar memudar di bawah tab bar supaya isi tidak menabrak. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 h-32.5 bg-[linear-gradient(to_bottom,var(--unio-fade-clear),var(--unio-background)_60%)] md:hidden"
      />
      <nav
      aria-label={t("main")}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center gap-2 px-4 pb-[max(1.5rem,calc(env(safe-area-inset-bottom)+0.5rem))] md:hidden"
    >
      <ul className="pointer-events-auto flex items-center rounded-(--radius-full) border border-border bg-surface p-1 shadow-(--shadow-surface-floating)">
        {TAB_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={active ? undefined : t(item.label)}
                className={cx(
                  "relative flex h-13 items-center justify-center rounded-(--radius-full) px-2.5",
                  "transition-colors duration-(--duration-fade)",
                  "before:absolute before:inset-y-0 before:-inset-x-0.5 before:content-['']",
                  active ? "text-ink" : "text-ink-secondary",
                )}
              >
                {active && (
                  <m.span
                    layoutId="tabbar-pill"
                    transition={spring}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-(--radius-full) bg-field"
                  />
                )}
                <m.span className="relative z-10 flex items-center" whileTap={{ scale: 0.9 }} transition={press}>
                  <Icon name={item.icon} filled={active} />
                  <AnimatePresence initial={false}>
                    {active && (
                      <m.span
                        key="label"
                        initial={{ width: 0, opacity: 0 }}
                        animate={{ width: "auto", opacity: 1 }}
                        exit={{ width: 0, opacity: 0 }}
                        transition={spring}
                        className="overflow-hidden"
                      >
                        <span className="t-subheadline-em block pr-1 pl-1.5 whitespace-nowrap">{t(item.label)}</span>
                      </m.span>
                    )}
                  </AnimatePresence>
                </m.span>
              </Link>
            </li>
          );
        })}
      </ul>
      <m.button
        type="button"
        onClick={onCapture}
        aria-label={t("quickCapture")}
        whileTap={{ scale: 0.92 }}
        transition={press}
        className="pointer-events-auto relative flex size-15 shrink-0 items-center justify-center rounded-(--radius-full) border border-border bg-surface text-ink shadow-(--shadow-surface-floating)"
      >
        <Icon name="add" size="large" />
      </m.button>
    </nav>
    </>
  );
}
