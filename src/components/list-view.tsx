"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Pencil, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { isHeld, holdDelete, releaseDelete, usePendingDeletes } from "@/lib/pending-deletes";
import { getTemplate, type StatusCode, statusOf } from "@/lib/templates";
import type { ItemDto, ListDetail } from "@/lib/types";
import { Dialog } from "./dialog";
import { ListIcon } from "./icons";
import { ItemCard } from "./item-card";
import { ItemForm } from "./item-form";
import { ListDialog } from "./list-dialog";
import { PetCard, PetPage } from "./pet";
import { SortableArea } from "./sortable";

/** Everything written in an entry, for the search. */
function searchText(item: ItemDto): string {
  const values = Object.values({ ...item.data, status: "" }).flat().map((v) => (v && typeof v === "object" ? Object.values(v).join(" ") : v));
  return [item.title, ...item.notes.map((n) => n.text), ...values].join("\n").toLocaleLowerCase("ru");
}

export function ListView({
  id, itemId, onBack, onOpenItem,
}: { id: string; itemId: string | null; onBack: () => void; onOpenItem: (itemId: string | null) => void }) {
  const qc = useQueryClient();
  const key = ["list", id];
  const { data, error, refetch } = useQuery({ queryKey: key, queryFn: () => api<ListDetail>(`lists/${id}`) });
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusCode | null>(null);
  const [editList, setEditList] = useState(false);
  const [deleting, setDeleting] = useState<ItemDto | null>(null);
  const hidden = usePendingDeletes();

  const refresh = () =>
    Promise.all([qc.invalidateQueries({ queryKey: key }), qc.invalidateQueries({ queryKey: ["lists"] })]);

  /** Shows the change at once and rolls it back if the server refuses. */
  const optimistic = useMutation({
    mutationFn: (m: { items: ItemDto[]; request: () => Promise<unknown> }) => m.request(),
    onMutate: async (m) => {
      await qc.cancelQueries({ queryKey: key });
      const before = qc.getQueryData<ListDetail>(key);
      if (before) qc.setQueryData<ListDetail>(key, { ...before, items: m.items });
    },
    onError: (e) => toast.error(e.message),
    onSettled: refresh,
  });

  if (!data) {
    return (
      <main className="px-4 py-5 sm:px-6">
        <button className="btn glass px-3!" onClick={onBack}><ArrowLeft className="size-5" aria-hidden />Все списки</button>
        {error ? (
          <div className="mt-4 panel rounded-3xl p-8 text-center">
            <p className="mb-4">{error.message}</p>
            <button className="btn btn-main" onClick={() => refetch()}>Повторить</button>
          </div>
        ) : (
          <div aria-busy="true" aria-label="Загрузка списка" className="mt-4 h-52 animate-pulse rounded-3xl bg-sunken" />
        )}
      </main>
    );
  }

  const { list } = data;
  const template = getTemplate(list.template);
  const items = data.items.filter((i) => !hidden.has(i.id));
  const q = query.trim().toLocaleLowerCase("ru");
  const shown = items.filter(
    (i) =>
      (!status || statusOf(i.data) === status) &&
      (!q || searchText(i).includes(q)),
  );
  const patch = (item: ItemDto, change: Partial<ItemDto>, request: () => Promise<unknown>) =>
    optimistic.mutate({ items: data.items.map((i) => (i.id === item.id ? { ...i, ...change } : i)), request });

  function remove(item: ItemDto) {
    holdDelete(item.id);
    const commit = async () => {
      if (!isHeld(item.id)) return;
      try {
        await api(`items/${item.id}`, "DELETE");
      } catch (e) {
        toast.error(`«${item.title}» не удалось удалить. ${(e as Error).message}`);
      }
      await refresh();
      releaseDelete(item.id);
    };
    toast(`Запись «${item.title}» удалена`, {
      duration: 6000,
      action: { label: "Вернуть", onClick: () => releaseDelete(item.id) },
      onAutoClose: commit,
      onDismiss: commit,
    });
  }

  const deleteDialog = deleting && (
    <Dialog title="Удалить запись?" onClose={() => setDeleting(null)}>
      <p className="mb-6">Запись «{deleting.title}» будет удалена.</p>
      <div className="flex flex-wrap justify-end gap-3">
        <button className="btn btn-soft" onClick={() => setDeleting(null)}>Отмена</button>
        <button
          className="btn btn-danger"
          onClick={() => {
            remove(deleting);
            setDeleting(null);
            if (itemId) onOpenItem(null);
          }}
        >
          Удалить
        </button>
      </div>
    </Dialog>
  );
  const isPets = template.kind === "pet";
  const pet = isPets && itemId ? items.find((i) => i.id === itemId) : undefined;
  if (pet) {
    return (
      <>
        <PetPage key={pet.id} item={pet} template={template} listId={id} listTitle={list.title} onBack={() => onOpenItem(null)} onDelete={() => setDeleting(pet)} onSaved={refresh} />
        {deleteDialog}
      </>
    );
  }

  return (
    <main className="px-4 pb-28 pt-5 sm:px-6">
      <header className="relative mb-4 panel overflow-hidden rounded-3xl p-5 sm:p-7">
        <ListIcon name={list.icon} className="pointer-events-none absolute -bottom-8 -right-6 size-44 opacity-10" />
        <div className="relative mb-6 flex justify-between">
          <button className="btn -ml-2 -mt-2 px-2!" onClick={onBack}><ArrowLeft className="size-5" aria-hidden />Все списки</button>
          <button className="icon-btn -mr-2 -mt-2" onClick={() => setEditList(true)} aria-label="Изменить список"><Pencil className="size-5" aria-hidden /></button>
        </div>
        <h1 className="relative font-display text-2xl font-bold leading-tight sm:text-3xl">{list.title}</h1>
        {list.description && <p className="relative mt-2 whitespace-pre-wrap">{list.description}</p>}
      </header>

      <section aria-label="Новая запись" className="panel mb-6 rounded-3xl p-4 sm:p-5">
        <ItemForm template={template} listId={id} onSaved={refresh} />
      </section>

      {items.length > 5 && (
        <label className="relative mb-4 block">
          <span className="sr-only">Поиск по записям</span>
          <Search className="absolute left-3 top-3 size-5 text-muted" aria-hidden />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Найти запись" className="field pl-10!" />
        </label>
      )}
      {template.statuses && items.length > 0 && (
        <div role="group" aria-label="Показать записи" className="mb-4 flex flex-wrap gap-3">
          {[{ code: null, label: "Все" }, ...template.statuses].map((s) => (
            <button
              key={s.label} aria-pressed={status === s.code} onClick={() => setStatus(s.code)}
              className="min-h-10 rounded-xl glass px-3.5 text-sm font-medium aria-pressed:chosen aria-pressed:bg-none aria-pressed:pressed"
            >
              {s.label} {s.code ? items.filter((i) => statusOf(i.data) === s.code).length : items.length}
            </button>
          ))}
        </div>
      )}
      {shown.length === 0 && (
        <p className="panel rounded-2xl p-6 text-center">{items.length ? (q ? "Ничего не нашлось" : "Таких записей пока нет") : "Здесь появятся ваши записи"}</p>
      )}
      <SortableArea
        rows={shown}
        onReorder={(rows) => optimistic.mutate({ items: rows, request: () => api(`lists/${id}/order`, "PUT", { ids: rows.map((r) => r.id) }) })}
      >
        <ul className={isPets ? "grid grid-cols-2 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]" : "grid gap-4"}>
          {shown.map((item) => {
            const sortable = !q && !status && items.length > 1;
            return isPets ? (
              <PetCard key={item.id} item={item} sortable={sortable} onOpen={() => onOpenItem(item.id)} />
            ) : (
              <ItemCard key={item.id} item={item} template={template} listId={id} sortable={sortable} onPatch={patch} onDelete={() => setDeleting(item)} onSaved={refresh} />
            );
          })}
        </ul>
      </SortableArea>
      {deleteDialog}
      {editList && <ListDialog list={list} onClose={() => setEditList(false)} />}
    </main>
  );
}
