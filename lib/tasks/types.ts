/** Tipe tugas (TypeScript murni, tanpa kode Zod). Skema validasinya ada di `schema.ts`. */
export const TASK_LISTS = ["kantor", "pribadi", "ide"] as const;
export type TaskListId = (typeof TASK_LISTS)[number];

export type Subtask = { id: string; title: string; done: boolean };

export type Task = {
  id: string;
  title: string;
  list: TaskListId;
  /** ISO 8601; null = tanpa tenggat */
  due: string | null;
  /** Bila true, jam tidak ditampilkan */
  allDay: boolean;
  priority: boolean;
  done: boolean;
  repeat: "weekly" | null;
  notes: string;
  tags: string[];
  subtasks: Subtask[];
  /** Hapus = soft delete (Undo 5 detik di tugas 2.03) */
  deletedAt: string | null;
};

export type TasksStatus = "loading" | "ready" | "error";
export type TasksView = "today" | "upcoming" | "done";
