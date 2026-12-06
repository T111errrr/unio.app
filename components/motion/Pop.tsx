"use client";

import type { ReactNode } from "react";
import { m } from "motion/react";
import { useSprings } from "./useSprings";

/**
 * Pembungkus satu baris daftar: muncul dengan fade + membesar halus, hilang dengan mengecil + menutup tinggi,
 * dan baris di bawahnya bergeser mulus (layout). Pakai di dalam <AnimatePresence initial={false}>.
 */
export function Pop({ children, className }: { children: ReactNode; className?: string }) {
  const { soft, reduce } = useSprings();
  return (
    <m.div
      layout="position"
      initial={{ opacity: 0, scale: 0.96, height: 0 }}
      animate={{ opacity: 1, scale: 1, height: "auto" }}
      exit={{ opacity: 0, scale: 0.96, height: 0, transition: { duration: reduce ? 0 : 0.2, ease: [0.32, 0.72, 0, 1] } }}
      transition={soft}
      style={{ overflow: "hidden" }}
      className={className}
    >
      {children}
    </m.div>
  );
}
