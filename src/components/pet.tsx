"use client";

import { ArrowLeft, PawPrint, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import type { Template } from "@/lib/templates";
import type { ItemDto } from "@/lib/types";
import { hasValue, isLong, LongValue, Picture, ShortValue } from "./item-card";
import { ItemForm } from "./item-form";
import { Notes } from "./notes";
import { MainButton, PhotoSlot } from "./photo";
import { useSortableRow } from "./sortable";

/** Photo, name and year; the whole card opens the pet's page. */
export function PetCard({ item, sortable, onOpen }: { item: ItemDto; sortable: boolean; onOpen: () => void }) {
  const { row, handle } = useSortableRow(item.id, item.title, !sortable);
  const [failed, setFailed] = useState(false);
  const photo = item.images[0];
  return (
    <li {...row} className="panel relative rounded-3xl p-3">
      <button onClick={onOpen} className="block w-full rounded-2xl text-left">
        <span className="grid aspect-square w-full place-items-center overflow-hidden rounded-2xl bg-sunken text-muted">
          {photo && !failed ? (
            // eslint-disable-next-line @next/next/no-img-element -- private file behind a signed redirect
            <img src={`/api/images/${photo.id}`} alt="" loading="lazy" onError={() => setFailed(true)} className="size-full object-cover" />
          ) : (
            <PawPrint className="size-16 opacity-40" aria-hidden />
          )}
        </span>
        <span className={`block px-1 pb-1 pt-3 ${handle ? "pr-11" : ""}`}>
          <span className="block break-words font-semibold leading-snug">{item.title}</span>
          <span className="block min-h-5 text-sm text-muted">{hasValue(item.data.year) && `${item.data.year} год`}</span>
        </span>
      </button>
      {handle && <div className="absolute bottom-3 right-2">{handle}</div>}
    </li>
  );
}

export function PetPage({
  item, template, listId, listTitle, onBack, onDelete, onSaved,
}: {
  item: ItemDto; template: Template; listId: string; listTitle: string; onBack: () => void; onDelete: () => void; onSaved: () => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [photo, ...gallery] = item.images;
  const short = template.fields.filter((f) => !isLong(f) && hasValue(item.data[f.key]));
  const long = template.fields.filter((f) => isLong(f) && hasValue(item.data[f.key]));

  return (
    <main className="px-4 pb-28 pt-5 sm:px-6">
      <article className="panel mb-6 rounded-3xl p-5 sm:p-7">
        <div className="mb-5 flex justify-between">
          <button className="btn -ml-2 -mt-2 min-w-0 px-2!" onClick={onBack}><ArrowLeft className="size-5 flex-none" aria-hidden /><span className="truncate">{listTitle}</span></button>
          {!editing && (
            <div className="-mr-2 -mt-2 flex flex-none">
              <button className="icon-btn" onClick={() => setEditing(true)} aria-label={`Изменить: ${item.title}`}><Pencil className="size-5" aria-hidden /></button>
              <button className="icon-btn" onClick={onDelete} aria-label={`Удалить: ${item.title}`}><Trash2 className="size-5" aria-hidden /></button>
            </div>
          )}
        </div>
        {editing ? (
          <ItemForm template={template} listId={listId} item={item} onSaved={onSaved} onCancel={() => setEditing(false)} />
        ) : (
          <div className="flex gap-6 max-sm:flex-col sm:gap-8">
            {photo ? (
              <Picture key={photo.id} id={photo.id} title={item.title} className="aspect-square w-full flex-none self-start sm:w-64 lg:w-80" />
            ) : (
              <PhotoSlot itemId={item.id} title={item.title} className="aspect-square w-full self-start sm:w-64 lg:w-80" onSaved={onSaved}>
                <PawPrint className="size-20 opacity-40" aria-hidden />
              </PhotoSlot>
            )}
            <div className="min-w-0 flex-1">
              <h1 className="break-words font-display text-2xl font-bold leading-tight sm:text-3xl">{item.title}</h1>
              {short.length > 0 && (
                <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2">
                  {short.map((f) => (
                    <div key={f.key} className="contents">
                      <dt className="text-muted">{f.label}</dt>
                      <dd className="min-w-0 break-words font-medium"><ShortValue field={f} value={item.data[f.key]} /></dd>
                    </div>
                  ))}
                </dl>
              )}
              {short.length + long.length === 0 && (
                <div className="mt-4">
                  <p className="mb-4">Добавьте год рождения, породу, описание и прививки.</p>
                  <button className="btn btn-main" onClick={() => setEditing(true)}><Pencil className="size-5" aria-hidden />Заполнить</button>
                </div>
              )}
              {long.map((f) => <LongValue key={f.key} field={f} value={item.data[f.key]} />)}
            </div>
          </div>
        )}
      </article>
      {!editing && gallery.length > 0 && (
        <section className="panel mb-6 rounded-3xl p-5 sm:p-7">
          <h2 className="mb-4 font-display text-xl font-semibold">Фотографии</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]">
            {gallery.map((i) => (
              <div key={i.id} className="grid content-start gap-2">
                <Picture id={i.id} title={item.title} className="aspect-square w-full" />
                <MainButton imageId={i.id} title={item.title} label onSaved={onSaved} />
              </div>
            ))}
          </div>
        </section>
      )}
      <section className="panel rounded-3xl p-5 sm:p-7">
        <h2 className="font-display text-xl font-semibold">Заметки</h2>
        <Notes item={item} onSaved={onSaved} />
      </section>
    </main>
  );
}
