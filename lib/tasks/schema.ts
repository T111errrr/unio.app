import { z } from "zod";
import { TASK_LISTS } from "./types";

/**
 * Skema validasi tugas (dipakai bersama UI dan API nanti). Sengaja dipisah dari `types.ts`:
 * `types.ts` diimpor di hampir semua halaman, dan skema Zod (±12 kB terkompres) tidak boleh ikut terunduh
 * kalau hanya tipe yang dibutuhkan. Impor berkas ini hanya dari kode yang memang memvalidasi data.
 */
export const subtaskSchema = z.object({ id: z.string(), title: z.string().min(1), done: z.boolean().default(false) });

export const taskSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  list: z.enum(TASK_LISTS),
  /** ISO 8601; null = tanpa tenggat */
  due: z.string().nullable(),
  /** Bila true, jam tidak ditampilkan */
  allDay: z.boolean().default(false),
  priority: z.boolean().default(false),
  done: z.boolean().default(false),
  repeat: z.enum(["weekly"]).nullable().default(null),
  notes: z.string().default(""),
  tags: z.array(z.string()).default([]),
  subtasks: z.array(subtaskSchema).default([]),
  /** Hapus = soft delete (Undo 5 detik di tugas 2.03) */
  deletedAt: z.string().nullable().default(null),
});
