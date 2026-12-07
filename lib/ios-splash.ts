import devices from "./ios-splash-devices.json";

type Scheme = "light" | "dark";

/** Nama berkas gambar splash di /public/splash (dibuat oleh scripts/generate-ios-splash.mjs). */
export const iosSplashFile = (d: { w: number; h: number; dpr: number }, scheme: Scheme) => `iphone-${d.w}x${d.h}-${d.dpr}x-${scheme}.png`;

/**
 * Daftar `apple-touch-startup-image`: gambar yang ditampilkan iOS saat aplikasi dibuka dari layar utama
 * (sebelum kode kita jalan). Isinya sama dengan layar pemuatan (Splash) di aplikasi, jadi peralihannya mulus.
 */
export const iosStartupImages = devices.flatMap((d) =>
  (["light", "dark"] as const).map((scheme) => ({
    url: `/splash/${iosSplashFile(d, scheme)}`,
    media: `(device-width: ${d.w}px) and (device-height: ${d.h}px) and (-webkit-device-pixel-ratio: ${d.dpr}) and (orientation: portrait) and (prefers-color-scheme: ${scheme})`,
  })),
);
