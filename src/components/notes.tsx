"use client";

import { useMutation } from "@tanstack/react-query";
import { NotebookPen, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { formatDay, toDay } from "@/lib/dates";
import type { ItemDto, NoteDto } from "@/lib/types";
import { Dialog } from "./dialog";

/** Notes of one entry. Each is saved, edited and deleted on its own. */
export function Notes({ item, onSaved }: { item: ItemDto; onSaved: () => Promise<unknown> }) {
  // "new" while a note is being written, or the id of the note being edited
  const [open, setOpen] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<NoteDto | null>(null);
  const remove = useMutation({
    mutationFn: (note: NoteDto) => api(`notes/${note.id}`, "DELETE"),
    onSuccess: async () => {
      await onSaved();
      setDeleting(null);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <section aria-label={`Заметки: ${item.title}`} className="mt-4 grid gap-3">
      {open === "new" ? (
        <NoteForm save={(text) => api(`items/${item.id}/notes`, "POST", { text })} onSaved={onSaved} onClose={() => setOpen(null)} />
      ) : (
        <button className="btn btn-soft justify-self-start" onClick={() => setOpen("new")}>
          <NotebookPen className="size-5" aria-hidden />Новая заметка
        </button>
      )}
      {item.notes.length > 0 && (
        <ul className="grid gap-3">
          {item.notes.map((note) => (
            <li key={note.id}>
              {open === note.id ? (
                <NoteForm initial={note.text} save={(text) => api(`notes/${note.id}`, "PATCH", { text })} onSaved={onSaved} onClose={() => setOpen(null)} />
              ) : (
                <div className="flex gap-2 rounded-2xl bg-sunken py-2 pl-4 pr-1 pressed">
                  <div className="min-w-0 flex-1 py-1">
                    <p className="text-sm text-muted">{formatDay(toDay(new Date(note.createdAt)))}</p>
                    <p className="whitespace-pre-wrap break-words">{note.text}</p>
                  </div>
                  <div className="flex flex-none max-sm:flex-col">
                    <button className="icon-btn" aria-label="Изменить заметку" onClick={() => setOpen(note.id)}><Pencil className="size-5" aria-hidden /></button>
                    <button className="icon-btn" aria-label="Удалить заметку" onClick={() => setDeleting(note)}><Trash2 className="size-5" aria-hidden /></button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {deleting && (
        <Dialog title="Удалить заметку?" onClose={() => setDeleting(null)}>
          <p className="mb-6 line-clamp-4 whitespace-pre-wrap break-words">{deleting.text}</p>
          <div className="flex flex-wrap justify-end gap-3">
            <button className="btn btn-soft" onClick={() => setDeleting(null)}>Отмена</button>
            <button className="btn btn-danger" disabled={remove.isPending} onClick={() => remove.mutate(deleting)}>Удалить</button>
          </div>
        </Dialog>
      )}
    </section>
  );
}

function NoteForm({
  initial = "", save, onSaved, onClose,
}: { initial?: string; save: (text: string) => Promise<unknown>; onSaved: () => Promise<unknown>; onClose: () => void }) {
  const [text, setText] = useState(initial);
  const submit = useMutation({
    mutationFn: () => save(text),
    onSuccess: async () => {
      await onSaved();
      onClose();
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!submit.isPending) submit.mutate();
      }}
    >
      <textarea className="field" rows={3} aria-label="Текст заметки" placeholder="Напишите заметку" value={text} onChange={(e) => setText(e.target.value)} maxLength={20000} required autoFocus />
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="btn btn-soft" onClick={onClose}>Отмена</button>
        <button className="btn btn-main" disabled={submit.isPending || !text.trim()}>{submit.isPending ? "Сохраняем…" : "Сохранить заметку"}</button>
      </div>
    </form>
  );
}
