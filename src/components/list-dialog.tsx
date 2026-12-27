"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { TEMPLATES, type Template } from "@/lib/templates";
import type { ListDto } from "@/lib/types";
import { Dialog } from "./dialog";
import { ICONS, ListIcon } from "./icons";

export function ListDialog({
  list, onClose, onCreated,
}: { list: ListDto | null; onClose: () => void; onCreated?: (id: string) => void }) {
  const [template, setTemplate] = useState<Template | null>(null);
  if (!list && !template) {
    return (
      <Dialog title="Какой список создать?" onClose={onClose} wide>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TEMPLATES.map((t) => (
            <li key={t.id}>
              <button onClick={() => setTemplate(t)} className="flex h-full w-full items-center gap-3 rounded-2xl glass p-3 text-left hover:text-action">
                <span className="grid size-11 flex-none place-items-center rounded-xl bg-card raised text-ink"><ListIcon name={t.icon} className="size-6" /></span>
                <span>
                  <span className="block font-semibold leading-tight">{t.name}</span>
                  <span className="block text-sm leading-tight text-muted">{t.hint}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex justify-end"><button className="btn btn-soft" onClick={onClose}>Отмена</button></div>
      </Dialog>
    );
  }
  return <Details list={list} template={template} onBack={() => setTemplate(null)} onClose={onClose} onCreated={onCreated} />;
}

function Details({
  list, template, onBack, onClose, onCreated,
}: {
  list: ListDto | null; template: Template | null; onBack: () => void; onClose: () => void; onCreated?: (id: string) => void;
}) {
  const qc = useQueryClient();
  const [title, setTitle] = useState(list?.title ?? (template && template.id !== "custom" ? template.name : ""));
  const [description, setDescription] = useState(list?.description ?? "");
  const [icon, setIcon] = useState(list?.icon ?? template?.icon ?? "list");

  const save = useMutation({
    mutationFn: async () => {
      const payload = { title, description, icon };
      if (list) {
        await api(`lists/${list.id}`, "PATCH", payload);
        return null;
      }
      return (await api<{ id: string }>("lists", "POST", { ...payload, template: template!.id })).id;
    },
    onSuccess: async (id) => {
      await qc.invalidateQueries({ queryKey: ["lists"] });
      if (list) await qc.invalidateQueries({ queryKey: ["list", list.id] });
      if (id && onCreated) onCreated(id);
      else onClose();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Dialog title={list ? "Изменить список" : "Новый список"} onClose={onClose}>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <label className="grid gap-1.5">
          <span className="text-sm font-medium">Название</span>
          <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={300} autoFocus />
        </label>
        <label className="grid gap-1.5">
          <span className="text-sm font-medium">Описание</span>
          <textarea className="field" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} />
        </label>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Значок</legend>
          <div className="flex flex-wrap gap-1">
            {Object.entries(ICONS).map(([name, { label }]) => (
              <button type="button" key={name} aria-label={label} aria-pressed={icon === name} onClick={() => setIcon(name)}
                className="grid size-10 place-items-center rounded-xl aria-pressed:bg-card aria-pressed:text-ink">
                <ListIcon name={name} className="size-5" />
              </button>
            ))}
          </div>
        </fieldset>
        <div className="mt-2 flex flex-wrap justify-end gap-3">
          {!list && <button type="button" className="btn mr-auto px-2!" onClick={onBack}><ArrowLeft className="size-5" aria-hidden />Шаблоны</button>}
          <button type="button" className="btn btn-soft" onClick={onClose}>Отмена</button>
          <button className="btn btn-main" disabled={save.isPending}>{list ? "Сохранить" : "Создать"}</button>
        </div>
      </form>
    </Dialog>
  );
}
