/**
 * Preset gerak berbasis pegas (spring) ala Framer Motion.
 * Dipakai oleh komponen yang beranimasi lewat library `motion`. Dialog/sheet memakai pegas CSS (`--ease-spring`).
 * "Kurangi gerakan" ditangani di MotionProvider (reducedMotion), jadi tidak perlu dicek di sini.
 */
export const SPRING = { type: "spring", stiffness: 420, damping: 30, mass: 1 } as const;
/** Lebih lembut: dipakai untuk elemen besar / layout. */
export const SPRING_SOFT = { type: "spring", stiffness: 300, damping: 28, mass: 1 } as const;
/** Sangat cepat: umpan balik tekan (press). */
export const SPRING_PRESS = { type: "spring", stiffness: 600, damping: 32, mass: 0.8 } as const;
