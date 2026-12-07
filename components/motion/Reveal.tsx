"use client";

import type { ReactNode } from "react";
import { m } from "motion/react";
import { useSprings } from "./useSprings";

/**
 * Isi yang muncul naik + memudar dengan pegas, bisa ditunda (`delay`, detik) agar bagian-bagian layar muncul bergantian.
 * Dengan "Kurangi gerakan" langsung tampil tanpa animasi.
 */
export function Reveal({ children, delay = 0, y = 14, className }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  const { soft, reduce } = useSprings();
  return (
    <m.div
      initial={reduce ? false : { opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduce ? { duration: 0 } : { ...soft, delay }}
      className={className}
    >
      {children}
    </m.div>
  );
}
