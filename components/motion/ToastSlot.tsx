"use client";

import type { ReactNode } from "react";
import { AnimatePresence, m } from "motion/react";
import { useSprings } from "./useSprings";

/**
 * Tempat toast melayang: masuk naik dengan pegas, keluar memudar turun (bukan hilang mendadak).
 * `className` = posisi (fixed, bottom, dst.). Isi toast boleh berganti selama tampil.
 */
export function ToastSlot({ show, className, children }: { show: boolean; className?: string; children: ReactNode }) {
  const { spring, reduce } = useSprings();
  return (
    <AnimatePresence>
      {show && (
        <m.div
          key="toast"
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.97, transition: { duration: reduce ? 0 : 0.18, ease: [0.4, 0, 0.6, 1] } }}
          transition={spring}
          className={className}
        >
          {children}
        </m.div>
      )}
    </AnimatePresence>
  );
}
