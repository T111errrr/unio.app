import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Unio",
    short_name: "Unio",
    description: "One app for your everything.",
    start_url: "/",
    display: "standalone",
    // Sama dengan latar aplikasi (token --unio-background terang), supaya splash Android/iOS menyatu dengan layar pemuatan.
    background_color: "#f4f4f4",
    theme_color: "#f4f4f4",
    orientation: "portrait",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
