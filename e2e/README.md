# Uji end-to-end (alur nyata di browser)

Menguji aplikasi seperti dipakai orang: klik, ketik, pindah halaman, lalu memeriksa hasilnya.
Memakai Playwright dengan Microsoft Edge yang sudah terpasang (tidak ada unduhan browser).

## Cara menjalankan

```bash
npm run test:e2e                          # semua uji (± 9 menit, sapuan halaman paling lama)
npx playwright test e2e/tasks.spec.ts     # satu berkas saja (cepat)
npx playwright test -g "transfer"         # uji yang namanya mengandung kata tertentu
npx playwright test --ui                  # jendela interaktif (melihat langkah demi langkah)
```

- Bila server `npm run dev` sudah menyala di `localhost:3000`, uji memakainya. Kalau belum, uji menyalakannya sendiri.
- Komputer tanpa Edge: `PW_CHANNEL=chrome npm run test:e2e`.
- Uji yang gagal menyimpan jejaknya di `test-results/` (buka dengan `npx playwright show-trace <berkas trace.zip>`).

## Isi

| Berkas | Yang diuji |
| --- | --- |
| `tasks.spec.ts` | Selesai, filter list, detail (judul, prioritas, subtugas), Duplikat, Hapus + Undo, Tugas baru, Ctrl+N / Esc, sheet di HP |
| `finance.spec.ts` | Filter transaksi, Transfer + Undo, tambah kantong, detail/edit/hapus transaksi, Atur budget (budget, kata kunci, kategori), detail kantong & Paylater |
| `notes.spec.ts` | Editor panel + simpan otomatis, sematkan, catatan baru, cari, hapus + Undo, pindah folder, editor di HP |
| `inbox-search-settings.spec.ts` | Inbox (lengkapi, simpan tugas, hapus semua), Ctrl+K, Pengaturan (tema, bahasa, notifikasi, Shortcuts, Cabut key, Hapus akun), Recap, Catat cepat |
| `persist-auth-onboarding.spec.ts` | Data tetap ada saat pindah halaman, Masuk/Daftar/Lupa password, onboarding, alur di HP (tab bar, geser tugas) |
| `motion.spec.ts` | Animasi **diukur** per frame (tab bar, sheet pegas, layar penuh, sidebar, daftar, toast) dan "Kurangi gerakan" |
| `splash.spec.ts` | Layar pemuatan (Splash), alur awal Intro/Today, `/?ulang=1`, Kurangi gerakan |
| `onboarding-anim.spec.ts` | Animasi Intro **diukur**: geser maju/mundur antar layar, teks muncul bergantian, ornamen muncul + melayang, Kurangi gerakan |
| `pwa.spec.ts` | PWA (hanya build produksi: CI, atau `E2E_PROD=1` dengan `npm run start`): gambar splash iOS (24 gambar, ukuran piksel), manifest, service worker (cache + offline) |
| `smoke.spec.ts` | Semua halaman di HP / tablet / desktop: tanpa error konsol, tanpa layar error, tanpa geser horizontal |

## Catatan

- Data contoh disimpan di memori browser; setiap uji mulai dari data awal.
- Server dev dibatasi 2 proses pekerja (`next.config.ts`), dan Playwright hanya memakai 1 pekerja, supaya RAM tidak habis.
- `npm test` (vitest) tetap hanya untuk uji unit `*.test.ts`; uji di folder ini bernama `*.spec.ts`.
