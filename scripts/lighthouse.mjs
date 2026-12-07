// Ukur kecepatan halaman utama (HP) pada server produksi. Jalankan: npm run lighthouse
// Butuh `npm run build` dulu. Skrip ini menyalakan `next start` sendiri di port 3100 lalu mematikannya.
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";

const PORT = 3100;
const BASE = `http://localhost:${PORT}`;
const PAGES = ["/today", "/tasks", "/finance", "/inbox"];
const MIN = { performance: 80, accessibility: 90 };
const OUT = ".lighthouse";
fs.mkdirSync(OUT, { recursive: true });

const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { stdio: "ignore" });
const stop = () => server.kill();
process.on("exit", stop);

async function waitUp() {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${BASE}/today`)).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("Server tidak naik dalam 60 detik");
}

let failed = false;
try {
  await waitUp();
  for (const p of PAGES) {
    const file = `${OUT}/${p.slice(1)}.json`;
    execFileSync(
      process.platform === "win32" ? "npx.cmd" : "npx",
      ["--yes", "lighthouse@12", `${BASE}${p}`, "--quiet", "--output=json", `--output-path=${file}`, "--only-categories=performance,accessibility",
       "--chrome-flags=--headless=new --no-sandbox"],
      { stdio: "inherit", shell: process.platform === "win32" },
    );
    const c = JSON.parse(fs.readFileSync(file, "utf8")).categories;
    const perf = Math.round(c.performance.score * 100);
    const a11y = Math.round(c.accessibility.score * 100);
    const ok = perf >= MIN.performance && a11y >= MIN.accessibility;
    if (!ok) failed = true;
    console.log(`${ok ? "OK  " : "GAGAL"} ${p}  performa ${perf}  aksesibilitas ${a11y}`);
  }
} finally {
  stop();
}
process.exit(failed ? 1 : 0);
