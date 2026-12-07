import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Batasi proses pekerja: di komputer 20 inti Next membuka ~19 proses sekaligus, memori habis,
  // lalu muncul error "Jest worker encountered child process exceptions".
  experimental: { cpus: 2 },
  async headers() {
    // Service worker harus selalu dicek ulang ke server, supaya pembaruan sampai ke pengguna.
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
