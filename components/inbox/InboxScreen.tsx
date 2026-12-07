"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { AnimatePresence } from "motion/react";
import { Pop } from "@/components/motion/Pop";
import { Sheet } from "@/components/ui/Sheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { ToastSlot } from "@/components/motion/ToastSlot";
import { Toast } from "@/components/ui/Toast";
import { useRouter } from "@/i18n/navigation";
import { cx } from "@/lib/cx";
import { financeStore } from "@/lib/finance/store";
import { inboxStore, useInbox, type InboxItem } from "@/lib/inbox/store";
import { tasksStore } from "@/lib/tasks/store";
import { useMediaQuery } from "@/lib/use-media-query";

const CARD = "rounded-(--radius-card) border border-border bg-surface px-4 py-3 shadow-(--shadow-card-soft)";
const POCKETS = ["Cash", "Bank Jago", "Superbank"];
const CATEGORIES = ["food", "coffee", "transport", "shopping"] as const;
type Filter = "all" | "expense" | "task";
type Scenario = "default" | "empty" | "error" | "offline";

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

export function InboxScreen() {
  const t = useTranslations("inbox");
  const tcap = useTranslations("capture");
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const params = useSearchParams();
  const scenario = (params.get("state") ?? "default") as Scenario;
  const { status, items, unsynced } = useInbox();
  const [filter, setFilter] = useState<Filter>("all");
  const [fixId, setFixId] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ item: InboxItem; label: string; revert?: () => void } | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [selId, setSelId] = useState<string | null>(null);
  const wide = useMediaQuery("(min-width: 1024px)");

  useEffect(() => {
    setNow(new Date());
    inboxStore.load(scenario);
  }, [scenario]);
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(timer);
  }, [undo]);

  const counts = { all: items.length, expense: items.filter((i) => i.kind === "expense").length, task: items.filter((i) => i.kind === "task").length };
  const shown = items.filter((i) => filter === "all" || i.kind === filter);
  const fixing = items.find((i) => i.id === fixId) ?? null;
  // Desktop: entri terpilih di panel kanan (default entri pertama).
  const selected = wide ? (shown.find((i) => i.id === selId) ?? shown[0] ?? null) : null;
  const dateFmt = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" }), [locale]);

  function when(i: InboxItem) {
    const d = new Date(i.at);
    if (!now) return "";
    const diff = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86_400_000);
    return diff === 0 ? hhmm(d) : diff === 1 ? t("yesterday") : dateFmt.format(d);
  }

  function remove(i: InboxItem) {
    const taken = inboxStore.take(i.id);
    if (taken) setUndo({ item: taken, label: t("deleted") });
  }
  function saveTask(i: InboxItem) {
    const taken = inboxStore.take(i.id);
    if (!taken) return;
    const id = tasksStore.add({ title: i.title ?? i.raw, list: "pribadi", due: i.dateHint ?? null, allDay: false, priority: false });
    setUndo({ item: taken, label: t("taskSaved"), revert: () => tasksStore.discard(id) });
  }
  function complete(i: InboxItem, pocket: string, category: string) {
    const taken = inboxStore.take(i.id);
    if (!taken) return;
    const id = financeStore.add({ kind: "expense", amount: i.amount ?? 0, category, note: i.raw.replace(/^(rp)?\s*[\d.,]+\s*((rb|ribu|k|jt|juta)\b)?\s*/i, "") || i.raw, pocket });
    setUndo({ item: taken, label: t("completed"), revert: () => financeStore.remove(id) });
    setFixId(null);
  }

  function removeAll() {
    const all = [...items];
    const first = all.shift();
    if (!first) return;
    all.forEach((i) => inboxStore.take(i.id));
    const taken = inboxStore.take(first.id);
    if (taken) setUndo({ item: taken, label: t("deleted"), revert: () => all.forEach((i) => inboxStore.put(i)) });
  }

  const loading = status === "loading";
  const error = status === "error";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 pb-35 md:max-w-none md:px-10 md:pt-9 md:pb-10">
      <header className="grid grid-cols-[44px_1fr_44px] items-center gap-2 py-2 md:hidden">
        <IconButton icon="chevron-left" label={tc("back")} className="size-11" onClick={() => router.back()} />
        <h1 className="t-headline text-center">{t("title")}</h1>
        {items.length > 0 && !loading && !error ? (
          <ActionMenu label={t("more")} items={[{ icon: "delete", label: t("deleteAll"), destructive: true, onSelect: removeAll }]} />
        ) : (
          <span aria-hidden className="size-11" />
        )}
      </header>
      <div className="hidden items-start justify-between gap-3 md:flex">
        <h1 className="t-large-title">{t("title")}</h1>
        {items.length > 0 && !loading && !error && (
          <Button variant="secondary" icon="delete" fullWidth={false} className="whitespace-nowrap" onClick={removeAll}>{t("deleteAll")}</Button>
        )}
      </div>

      {error ? (
        <section role="alert" className={cx(CARD, "flex flex-col items-center gap-2 pb-4 text-center")}>
          <span className="pt-4 text-destructive"><Icon name="warning" size="xlarge" /></span>
          <h2 className="t-title-3">{t("errorTitle")}</h2>
          <p className="t-subheadline text-ink-secondary">{t("errorBody")}</p>
          <Button icon="retry" onClick={() => inboxStore.load(scenario)}>{tcap("retry")}</Button>
        </section>
      ) : loading ? (
        <div aria-busy="true" className="flex flex-col gap-4">
          <Skeleton className="h-6 w-2/3 rounded-(--radius-m)" />
          <Skeleton className="h-44 rounded-(--radius-card)" />
          <Skeleton className="h-44 rounded-(--radius-card)" />
        </div>
      ) : items.length === 0 ? (
        <section className={cx(CARD, "flex flex-col items-center gap-2 px-6 py-10 text-center")}>
          <span className="text-ink-secondary"><Icon name="nav-inbox" size="xlarge" /></span>
          <h2 className="t-title-3">{t("emptyTitle")}</h2>
          <p className="t-subheadline text-ink-tertiary">{t("emptyBody")}</p>
        </section>
      ) : (
        <>
          <p className="t-accent-serif-sm text-ink-secondary">{t("intro", { count: items.length })}</p>
          <div className="flex gap-2" role="group" aria-label={t("filter")}>
            {(["all", "expense", "task"] as const).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={cx(
                  "t-footnote-em relative h-[30px] rounded-(--radius-m) px-3 before:absolute before:-inset-y-[7px] before:inset-x-0 before:content-['']",
                  filter === f ? "bg-accent text-on-accent shadow-(--shadow-button-bevel)" : "bg-field text-ink",
                )}
              >
                {t(`f.${f}`)} · {counts[f]}
              </button>
            ))}
          </div>
          <div className="contents lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start lg:gap-4">
          <div className="contents md:flex md:min-w-0 md:flex-col md:gap-3">
          <AnimatePresence initial={false}>
          {shown.map((i) => (
            <Pop key={`row-${i.id}`} className="hidden lg:block">
            <button
              type="button"
              onClick={() => setSelId(i.id)}
              aria-current={selected?.id === i.id ? "true" : undefined}
              className={cx(
                "hidden min-h-18 items-center gap-3 rounded-(--radius-card) border bg-surface px-4 py-3 text-left shadow-(--shadow-card-soft) lg:flex",
                selected?.id === i.id ? "border-2 border-accent" : "border-border",
              )}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-(--radius-m) bg-field">
                <Icon name={i.kind === "task" ? "nav-tasks" : "nav-finance"} size="small" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="t-headline block truncate">{i.raw}</span>
                <span className="t-footnote block text-ink-secondary">{i.source} · {when(i)}</span>
              </span>
              <Badge type={i.issue === "date" ? "info" : "warning"}>
                {i.issue === "date" && i.dateHint ? t("dateRead", { date: dateFmt.format(new Date(i.dateHint)) }) : t(`issue.${i.issue}`)}
              </Badge>
            </button>
            </Pop>
          ))}
          </AnimatePresence>
          <AnimatePresence initial={false}>
          {shown.map((i) => (
            <Pop key={i.id} className="lg:hidden">
            <section className={cx(CARD, "flex flex-col gap-2.5 py-4")}>
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-(--radius-m) bg-field">
                  <Icon name={i.kind === "task" ? "nav-tasks" : "nav-finance"} size="small" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="t-headline truncate">{i.raw}</p>
                  <p className="t-footnote text-ink-secondary">{i.source} · {when(i)}</p>
                </div>
              </div>
              <div>
                <Badge type={i.issue === "date" ? "info" : "warning"}>
                  {i.issue === "date" && i.dateHint ? t("dateRead", { date: dateFmt.format(new Date(i.dateHint)) }) : t(`issue.${i.issue}`)}
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <Button variant="secondary" onClick={() => remove(i)}>{t("delete")}</Button>
                {i.kind === "task" ? (
                  <Button onClick={() => saveTask(i)}>{t("saveTask")}</Button>
                ) : (
                  <Button onClick={() => setFixId(i.id)}>{t("complete")}</Button>
                )}
              </div>
            </section>
            </Pop>
          ))}
          </AnimatePresence>
          </div>
          {selected && (
            <aside className="sticky top-8 hidden flex-col gap-4 rounded-(--radius-card) border border-border bg-surface p-6 shadow-(--shadow-card-soft) lg:flex">
              <div className="flex items-center justify-between gap-2">
                <h2 className="t-headline">{t("panelTitle")}</h2>
                <IconButton icon="delete" label={t("delete")} className="size-11" onClick={() => remove(selected)} />
              </div>
              {selected.kind === "task" ? (
                <>
                  <p className="t-title-2 pt-4">{selected.title ?? selected.raw}</p>
                  {selected.dateHint && <Badge type="info">{t("dateRead", { date: dateFmt.format(new Date(selected.dateHint)) })}</Badge>}
                  <p className="t-footnote text-ink-secondary">{t("fromSiri", { source: selected.source, raw: selected.raw })}</p>
                  <div className="grid grid-cols-2 gap-3 pt-6">
                    <Button variant="secondary" onClick={() => setSelId(shown.find((x) => x.id !== selected.id)?.id ?? null)}>{t("skip")}</Button>
                    <Button icon="check" onClick={() => saveTask(selected)}>{t("save")}</Button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-col items-center gap-1 pt-2">
                    <p className="flex items-baseline gap-2"><span className="t-title-3 text-ink-secondary">Rp</span><span className="t-large-title">−{new Intl.NumberFormat("id-ID").format(selected.amount ?? 0)}</span></p>
                    <p className="t-accent-serif-sm text-ink-secondary">{selected.raw.replace(/^(rp)?\s*[\d.,]+\s*((rb|ribu|k|jt|juta)\b)?\s*/i, "") || selected.raw}</p>
                  </div>
                  <p className="t-footnote text-ink-secondary">{t("fromSiri", { source: selected.source, raw: selected.raw })}</p>
                  <CompleteForm key={selected.id} item={selected} onSave={complete} onSkip={() => setSelId(shown.find((x) => x.id !== selected.id)?.id ?? null)} />
                </>
              )}
            </aside>
          )}
          </div>
        </>
      )}

      <CompleteSheet item={wide ? null : fixing} onClose={() => setFixId(null)} onSave={complete} />

      <ToastSlot show={!!(undo || (unsynced && !loading && !error))} className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] z-30 flex justify-center md:bottom-8">
        {undo ? (
          <Toast
            message={undo.label}
            actionLabel={t("undo")}
            onAction={() => {
              undo.revert?.();
              inboxStore.put(undo.item);
              setUndo(null);
            }}
            className="pointer-events-auto"
          />
        ) : (
          <Toast type="notSynced" message={t("unsynced")} actionLabel={tcap("retry")} onAction={() => inboxStore.retrySync()} className="pointer-events-auto" />
        )}
      </ToastSlot>
    </div>
  );
}

function CompleteSheet({ item, onClose, onSave }: { item: InboxItem | null; onClose: () => void; onSave: (i: InboxItem, pocket: string, category: string) => void }) {
  const t = useTranslations("inbox");
  return (
    <Sheet open={!!item} onClose={onClose} title={t("complete")}>
      {item && (
        <div className="flex flex-col gap-4">
          <p className="t-body-em">{item.raw}</p>
          <CompleteForm key={item.id} item={item} onSave={onSave} />
        </div>
      )}
    </Sheet>
  );
}

/** Pilih kantong + kategori, lalu simpan. Dipakai di Sheet (mobile) dan panel kanan (desktop). */
function CompleteForm({ item, onSave, onSkip }: { item: InboxItem; onSave: (i: InboxItem, pocket: string, category: string) => void; onSkip?: () => void }) {
  const t = useTranslations("inbox");
  const tcap = useTranslations("capture");
  const [pocket, setPocket] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(item.category ?? null);

  const ready = !!pocket && !!category;
  const chip = (on: boolean) =>
    cx("t-footnote-em relative h-9 rounded-(--radius-m) px-4 before:absolute before:-inset-y-1 before:inset-x-0 before:content-['']", on ? "bg-accent text-on-accent" : "bg-field text-ink");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="t-subheadline text-ink-secondary">{t("pickPocket")}</p>
        <div className="flex flex-wrap gap-2">
          {POCKETS.map((p) => (
            <button key={p} type="button" aria-pressed={pocket === p} onClick={() => setPocket(p)} className={chip(pocket === p)}>{p}</button>
          ))}
        </div>
        {!pocket && onSkip && <p className="t-caption-1 text-ink-tertiary">{t("pocketRequired")}</p>}
      </div>
      <div className="flex flex-col gap-2">
        <p className="t-subheadline text-ink-secondary">{t("pickCategory")}</p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={chip(category === c)}>{tcap(`cat.${c}`)}</button>
          ))}
        </div>
      </div>
      {onSkip ? (
        <div className="grid grid-cols-2 gap-3 pt-4">
          <Button variant="secondary" onClick={onSkip}>{t("skip")}</Button>
          <Button icon="check" disabled={!ready} onClick={() => ready && onSave(item, pocket, category)}>{t("save")}</Button>
        </div>
      ) : (
        <Button disabled={!ready} onClick={() => ready && onSave(item, pocket, category)}>{t("saveExpense")}</Button>
      )}
    </div>
  );
}
