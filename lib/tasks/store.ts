"use client";

import { useSyncExternalStore } from "react";
import { createMockTasks } from "./mock";
import type { Task, TasksStatus } from "./types";

type State = { status: TasksStatus; tasks: Task[]; unsynced: boolean };
type Scenario = "default" | "empty" | "error" | "offline" | "loading";

let state: State = { status: "loading", tasks: [], unsynced: false };
let loaded: Scenario | null = null;
/** Tugas yang sudah ditambah sebelum pemuatan pertama (mis. dari Inbox); disimpan di sini supaya tahan pemuatan ganda. */
let seed: Task[] = [];
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

/** Lapisan data tipis. Tahap backend cukup mengganti isi fungsi-fungsi ini dengan Supabase. */
export const tasksStore = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  getSnapshot: () => state,
  load(scenario: Scenario = "default") {
    // Skenario yang sama sudah termuat: jangan timpa data yang baru ditambah/diubah pengguna saat pindah halaman.
    if (loaded === scenario && state.status === "ready") return;
    // Pemuatan pertama: tugas yang sudah ditambah sebelum halaman Tugas dibuka (mis. dari Inbox) tetap dipertahankan.
    if (loaded === null) seed = state.tasks;
    loaded = scenario;
    // ?state=loading menahan skeleton (untuk melihat state Loading di Figma). Skenario lain langsung siap, tanpa jeda buatan.
    if (scenario === "loading") return set({ status: "loading", unsynced: false });
    (() => {
      if (scenario === "error") return set({ status: "error", tasks: [] });
      set({
        status: "ready",
        tasks: scenario === "empty" ? seed : [...seed, ...createMockTasks()],
        unsynced: scenario === "offline",
      });
    })();
  },
  toggle(id: string) {
    set({ tasks: state.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) });
  },
  update(id: string, patch: Partial<Task>) {
    set({ tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  },
  toggleSubtask(id: string, subtaskId: string) {
    set({
      tasks: state.tasks.map((t) =>
        t.id === id ? { ...t, subtasks: t.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s)) } : t,
      ),
    });
  },
  addSubtask(id: string, title: string) {
    const sub = { id: `s${Date.now()}`, title, done: false };
    set({ tasks: state.tasks.map((t) => (t.id === id ? { ...t, subtasks: [...t.subtasks, sub] } : t)) });
  },
  /** Soft delete; Undo 5 detik menyusul di tugas 2.03. */
  remove(id: string) {
    set({ tasks: state.tasks.map((t) => (t.id === id ? { ...t, deletedAt: new Date().toISOString() } : t)) });
  },
  add(input: Pick<Task, "title" | "list" | "due" | "allDay" | "priority">): string {
    const id = `t${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const task: Task = { ...input, id, done: false, repeat: null, notes: "", tags: [], subtasks: [], deletedAt: null };
    set({ tasks: [task, ...state.tasks] });
    return id;
  },
  /** Salin tugas (belum selesai, subtugas direset). Mengembalikan id salinan; null bila tugas tidak ada. */
  duplicate(id: string, title?: string): string | null {
    const src = state.tasks.find((t) => t.id === id);
    if (!src) return null;
    const copyId = `t${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const copy: Task = {
      ...src,
      id: copyId,
      title: title ?? src.title,
      done: false,
      deletedAt: null,
      subtasks: src.subtasks.map((s, i) => ({ ...s, id: `${copyId}s${i}`, done: false })),
    };
    set({ tasks: [copy, ...state.tasks] });
    return copyId;
  },
  /** Hapus permanen (hanya untuk Undo tugas yang baru ditambah). */
  discard(id: string) {
    set({ tasks: state.tasks.filter((t) => t.id !== id) });
  },
  restore(id: string) {
    set({ tasks: state.tasks.map((t) => (t.id === id ? { ...t, deletedAt: null } : t)) });
  },
  retrySync() {
    set({ unsynced: false });
  },
};

export function useTasks(): State {
  return useSyncExternalStore(tasksStore.subscribe, tasksStore.getSnapshot, tasksStore.getSnapshot);
}
