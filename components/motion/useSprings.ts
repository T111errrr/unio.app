"use client";

import { SPRING, SPRING_PRESS, SPRING_SOFT } from "@/lib/motion";
import { useReduceMotion } from "@/lib/use-appearance";

const NONE = { duration: 0 } as const;

/**
 * Preset pegas yang menghormati "Kurangi gerakan": bila aktif, semua transisi berdurasi 0 (langsung).
 * Dipakai di komponen yang beranimasi dengan library `motion` (layout, whileTap, masuk/keluar daftar).
 */
export function useSprings() {
  const [reduce] = useReduceMotion();
  return reduce ? { spring: NONE, soft: NONE, press: NONE, reduce } : { spring: SPRING, soft: SPRING_SOFT, press: SPRING_PRESS, reduce };
}
