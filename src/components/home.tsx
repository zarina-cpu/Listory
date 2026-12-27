"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, Moon, Pencil, Plus, Search, Sun, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api, clearOfflineData } from "@/lib/api-client";
import { authClient } from "@/lib/auth/client";
import { plural } from "@/lib/dates";
import { getTemplate } from "@/lib/templates";
import type { ListSummary } from "@/lib/types";
import { Dialog } from "./dialog";
import { ListIcon } from "./icons";
import { ListDialog } from "./list-dialog";
import { SortableArea, useSortableRow } from "./sortable";

export function Home({ onOpen }: { onOpen: (id: string) => void }) {
  const qc = useQueryClient();
  const { data: lists, error, refetch } = useQuery({
    queryKey: ["lists"],
    queryFn: () => api<ListSummary[]>("lists"),
  });
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<ListSummary | "new" | null>(null);
  const [deleting, setDeleting] = useState<ListSummary | null>(null);

  const reorder = useMutation({
    mutationFn: (rows: ListSummary[]) => api("lists/order", "PUT", { ids: rows.map((r) => r.id) }),
    onMutate: async (rows) => {
      await qc.cancelQueries({ queryKey: ["lists"] });
      const before = qc.getQueryData(["lists"]);
      qc.setQueryData(["lists"], rows);
      return { before };
    },
    onError: (e, _rows, ctx) => {
      qc.setQueryData(["lists"], ctx?.before);
      toast.error(e.message);
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`lists/${id}`, "DELETE"),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["lists"] });
      setDeleting(null);
      toast.success("Список удалён");
    },
    onError: (e) => toast.error(e.message),
  });

  const q = query.trim().toLocaleLowerCase("ru");
  const shown = (lists ?? []).filter((l) => !q || `${l.title}\n${l.description}`.toLocaleLowerCase("ru").includes(q));

  return (
    <main className="px-4 pb-28 pt-5 sm:px-6">
      <header className="mb-6 flex items-center gap-2">
        <h1 className="mr-auto font-display text-2xl font-bold tracking-tight sm:text-3xl">Listory</h1>
        <ThemeButton />
        <SignOutButton />
      </header>

      {error && !lists ? (
        <div className="panel rounded-3xl p-8 text-center">
          <p className="mb-4">{error.message}</p>
          <button className="btn btn-main" onClick={() => refetch()}>Повторить</button>
        </div>
      ) : !lists ? (
        <div aria-busy="true" aria-label="Загрузка списков" className="grid gap-4">
          {[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-17 animate-pulse rounded-2xl bg-sunken" />)}
        </div>
      ) : lists.length === 0 ? (
        <div className="panel rounded-3xl p-8 sm:p-12">
          <h2 className="mb-2 font-display text-xl font-semibold">Создайте первый список</h2>
          <p className="mb-6 max-w-md text-muted">Выберите готовый шаблон, например покупки, фильмы или рецепты, либо начните с пустого списка.</p>
          <button className="btn btn-main" onClick={() => setEditing("new")}><Plus className="size-5" aria-hidden />Создать список</button>
        </div>
      ) : (
        <>
          <div className="mb-5 flex gap-3">
            <label className="relative flex-1">
              <span className="sr-only">Поиск по спискам</span>
              <Search className="absolute left-3 top-3 size-5 text-muted" aria-hidden />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Найти список" className="field pl-10!" />
            </label>
            <button className="btn btn-main" onClick={() => setEditing("new")}>
              <Plus className="size-5" aria-hidden />
              <span>Создать<span className="hidden sm:inline"> список</span></span>
            </button>
          </div>
          {shown.length === 0 && <p className="panel rounded-2xl p-6 text-center">По запросу «{query}» ничего не нашлось</p>}
          <SortableArea rows={shown} onReorder={(rows) => reorder.mutate(rows)}>
            <ul className="grid gap-4">
              {shown.map((l) => (
                <ListCard key={l.id} list={l} sortable={!q && lists.length > 1} onOpen={() => onOpen(l.id)} onEdit={() => setEditing(l)} onDelete={() => setDeleting(l)} />
              ))}
            </ul>
          </SortableArea>
        </>
      )}

      {editing && (
        <ListDialog
          list={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onCreated={(id) => {
            setEditing(null);
            onOpen(id);
          }}
        />
      )}
      {deleting && (
        <Dialog title="Удалить список?" onClose={() => setDeleting(null)}>
          <p className="mb-6">
            «{deleting.title}» и {plural(deleting.itemCount, "запись", "записи", "записей")} внутри будут удалены навсегда.
          </p>
          <div className="flex flex-wrap justify-end gap-3">
            <button className="btn btn-soft" onClick={() => setDeleting(null)}>Отмена</button>
            <button className="btn btn-danger" disabled={remove.isPending} onClick={() => remove.mutate(deleting.id)}>Удалить список</button>
          </div>
        </Dialog>
      )}
    </main>
  );
}

/** "отмечено 2" for ticks, "просмотрено 2" and the like for lists with statuses. */
function doneText(list: ListSummary): string {
  const { doneLabel, statuses } = getTemplate(list.template);
  if (!list.doneCount || (!doneLabel && !statuses)) return "";
  return `, ${statuses ? statuses.at(-1)!.label.toLocaleLowerCase("ru") : "отмечено"} ${list.doneCount}`;
}

function ListCard({
  list, sortable, onOpen, onEdit, onDelete,
}: { list: ListSummary; sortable: boolean; onOpen: () => void; onEdit: () => void; onDelete: () => void }) {
  const { row, handle } = useSortableRow(list.id, list.title, !sortable);
  const counts = plural(list.itemCount, "запись", "записи", "записей");
  return (
    <li {...row} className="relative flex items-center panel gap-3 rounded-2xl p-3 sm:gap-4">
      <span className="grid size-11 flex-none place-items-center rounded-xl bg-card raised text-ink">
        <ListIcon name={list.icon} className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold leading-snug">
          {/* The stretched button makes the whole row clickable; other controls sit above it. */}
          <button onClick={onOpen} className="text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-text">
            {list.title}
          </button>
        </h2>
        <p className="line-clamp-1 text-sm text-muted">
          {counts}
          {doneText(list)}
          {list.description && <span className="max-sm:hidden"> · {list.description}</span>}
        </p>
      </div>
      <div className="flex flex-none">
        <button className="icon-btn relative z-10 max-sm:w-9" aria-label={`Изменить список «${list.title}»`} onClick={onEdit}><Pencil className="size-5" aria-hidden /></button>
        <button className="icon-btn relative z-10 max-sm:w-9" aria-label={`Удалить список «${list.title}»`} onClick={onDelete}><Trash2 className="size-5" aria-hidden /></button>
        {handle}
      </div>
    </li>
  );
}

function ThemeButton() {
  function toggle() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
  }
  return (
    <button className="icon-btn glass" onClick={toggle} aria-label="Сменить тему: светлая или тёмная">
      <Moon className="size-5 in-data-[theme=dark]:hidden" aria-hidden />
      <Sun className="hidden size-5 in-data-[theme=dark]:block" aria-hidden />
    </button>
  );
}

function SignOutButton() {
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    const { error } = await authClient.signOut().catch(() => ({ error: true }));
    if (error) {
      setBusy(false);
      toast.error("Не удалось выйти. Проверьте интернет");
      return;
    }
    await clearOfflineData();
    window.location.href = "/auth/sign-in";
  }
  return (
    <button className="btn glass px-3!" onClick={signOut} disabled={busy}>
      <LogOut className="size-5" aria-hidden />Выйти
    </button>
  );
}
