import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Batasi proses pekerja: di komputer 20 inti Next membuka ~19 proses sekaligus, memori habis,
  // lalu muncul error "Jest worker encountered child process exceptions".
  experimental: { cpus: 2 },
};

export default withNextIntl(nextConfig);
