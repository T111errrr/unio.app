"use client";

import type { ReactNode } from "react";
import { LazyMotion, MotionConfig } from "motion/react";
import { SPRING } from "@/lib/motion";
import { useReduceMotion } from "@/lib/use-appearance";

// Dimuat setelah tampilan pertama: komponen `m` tampil statis dulu, lalu beranimasi begitu paketnya siap.
const loadFeatures = () => import("./features").then((mod) => mod.default);

/**
 * Pengaturan gerak untuk seluruh app: fitur layout/animasi dimuat malas (LazyMotion), pegas bawaan,
 * dan menghormati "Kurangi gerakan" (pengaturan app) serta prefers-reduced-motion (sistem).
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  const [reduce] = useReduceMotion();
  return (
    <LazyMotion features={loadFeatures}>
      <MotionConfig reducedMotion={reduce ? "always" : "user"} transition={SPRING}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
