"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "@/i18n/navigation";
import dynamic from "next/dynamic";
import { OnDemand } from "@/components/ui/OnDemand";

// Kode sheet/palet dimuat malas (dan dipanaskan saat browser menganggur), bukan ikut paket awal tiap halaman.
const loadCapture = () => import("@/components/capture/CaptureSheet");
const loadSearch = () => import("@/components/search/SearchOverlay");
const CaptureSheet = dynamic(() => loadCapture().then((m) => m.CaptureSheet), { ssr: false });
const SearchOverlay = dynamic(() => loadSearch().then((m) => m.SearchOverlay), { ssr: false });
import { SidebarBody } from "./SidebarBody";
import { TabBar } from "./TabBar";

/**
 * Kerangka aplikasi:
 * - < 768 px  : tab bar melayang + tombol tangkap
 * - 768–1279  : Sidebar Rail 72 px + drawer (sidebar penuh menggeser dari kiri)
 * - ≥ 1280    : Sidebar penuh 248 px
 */
export function AppShell({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [captureTab, setCaptureTab] = useState<"expense" | "income" | "task" | "note">("expense");
  const openCapture = (tab: "expense" | "income" | "task" | "note" = "expense") => {
    setCaptureTab(tab);
    setCaptureOpen(true);
  };
  const [searchOpen, setSearchOpen] = useState(false);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) dialog.showModal();
    if (!drawerOpen && dialog.open) dialog.close();
  }, [drawerOpen]);

  // Ctrl+N (atau Cmd+N) membuka Catat cepat.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        openCapture();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    const onSearch = () => setSearchOpen(true);
    // Event "unio:capture" boleh membawa { tab: "task" } untuk membuka tab tertentu (mis. tombol "Tugas baru").
    const onCapture = (e: Event) => openCapture((e as CustomEvent<{ tab?: "expense" | "income" | "task" | "note" }>).detail?.tab);
    window.addEventListener("keydown", onKey);
    window.addEventListener("unio:search", onSearch);
    window.addEventListener("unio:capture", onCapture);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("unio:search", onSearch);
      window.removeEventListener("unio:capture", onCapture);
    };
  }, []);

  // Tutup drawer saat pindah halaman.
  useEffect(() => setDrawerOpen(false), [pathname]);

  return (
    <div className="min-h-dvh bg-background text-ink md:flex">
      <aside className="sticky top-0 hidden h-dvh w-18 shrink-0 border-r border-divider md:block xl:hidden">
        <SidebarBody variant="rail" onToggle={() => setDrawerOpen(true)} onSearch={() => setSearchOpen(true)} onCapture={() => openCapture()} />
      </aside>
      <aside className="sticky top-0 hidden h-dvh w-62 shrink-0 border-r border-divider xl:block">
        <SidebarBody variant="full" onSearch={() => setSearchOpen(true)} onCapture={() => openCapture()} />
      </aside>

      <main className="min-w-0 flex-1">{children}</main>

      <TabBar onCapture={() => openCapture()} />
      <OnDemand when={captureOpen} preload={loadCapture}>
        <CaptureSheet initialTab={captureTab} open={captureOpen} onClose={() => setCaptureOpen(false)} />
      </OnDemand>
      <OnDemand when={searchOpen} preload={loadSearch}>
        <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      </OnDemand>

      {/* Drawer sidebar (hanya relevan di 768–1279 px). Esc dan klik di luar menutup. */}
      <dialog
        ref={drawerRef}
        onClose={(e) => { if (e.target === e.currentTarget) setDrawerOpen(false); }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setDrawerOpen(false);
        }}
        className="motion-drawer fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-62 max-w-none overflow-hidden bg-surface p-0 text-ink shadow-(--shadow-large) xl:hidden"
      >
        <OnDemand when={drawerOpen}>
          <SidebarBody variant="full" onToggle={() => setDrawerOpen(false)} onNavigate={() => setDrawerOpen(false)} onSearch={() => { setDrawerOpen(false); setSearchOpen(true); }} onCapture={() => { setDrawerOpen(false); openCapture(); }} />
        </OnDemand>
      </dialog>
    </div>
  );
}
