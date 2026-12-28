"use client";

import { Check, Copy, Eye, EyeOff, ExternalLink, Pencil, Star, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { addDays, formatDay, nextBirthday, plural, streak, toDay } from "@/lib/dates";
import { type Field, statusOf, type Template, type Vaccine } from "@/lib/templates";
import type { ItemDto } from "@/lib/types";
import { ItemForm } from "./item-form";
import { Notes } from "./notes";
import { MainButton, PhotoSlot } from "./photo";
import { useSortableRow } from "./sortable";
import { StatusPicker } from "./status-picker";

type Patch = (item: ItemDto, change: Partial<ItemDto>, request: () => Promise<unknown>) => void;

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what}: скопировано`);
  } catch {
    toast.error("Браузер не разрешил копирование");
  }
}

export function ItemCard({
  item, template, listId, sortable, onPatch, onDelete, onSaved,
}: {
  item: ItemDto; template: Template; listId: string; sortable: boolean; onPatch: Patch; onDelete: () => void; onSaved: () => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const { row, handle } = useSortableRow(item.id, item.title, !sortable || editing);

  // Same key in both views, so a note being written survives opening the editor
  const notes = <Notes key="notes" item={item} onSaved={onSaved} />;
  if (editing) {
    return (
      <li {...row} className="panel rounded-3xl p-4 sm:p-5">
        <ItemForm template={template} listId={listId} item={item} onSaved={onSaved} onCancel={() => setEditing(false)} />
        {notes}
      </li>
    );
  }
  const [photo, ...gallery] = item.images;
  // Posters and book covers are taller than they are wide
  const photoSize = ["movies", "books"].includes(template.id) ? "h-36 w-24" : "size-20 sm:size-24";
  const short = template.fields.filter((f) => !isLong(f) && !["secret", "url"].includes(f.type) && hasValue(item.data[f.key]));
  const long = template.fields.filter((f) => isLong(f) && hasValue(item.data[f.key]));
  const url = item.data.url as string | undefined;

  return (
    <li {...row} className="panel relative rounded-3xl p-4">
      <div className="flex gap-x-3 max-sm:flex-wrap">
        {template.doneLabel && (
          <button
            role="checkbox" aria-checked={item.done} aria-label={`${template.doneLabel}: ${item.title}`}
            onClick={() => onPatch(item, { done: !item.done }, () => api(`items/${item.id}`, "PATCH", { done: !item.done }))}
            className="grid size-11 flex-none place-items-center"
          >
            <span className={`grid size-7 place-items-center rounded-lg border-2 ${item.done ? "border-action bg-action text-on-action" : "border-muted bg-surface"}`}>
              {item.done && <Check className="size-5" strokeWidth={3} aria-hidden />}
            </span>
          </button>
        )}
        {photo ? (
          <Picture key={photo.id} id={photo.id} title={item.title} className={`flex-none ${photoSize}`} />
        ) : (
          template.photo && <PhotoSlot itemId={item.id} title={item.title} className="size-20" onSaved={onSaved} />
        )}
        <div className="min-w-0 flex-1 pt-2">
          <h3 className={`font-semibold leading-snug ${item.done && template.doneLabel ? "text-muted line-through" : ""}`}>{item.title}</h3>
          {short.length > 0 && (
            <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm">
              {short.map((f) => (
                <div key={f.key} className="flex gap-1">
                  <dt className="text-muted">{f.label}:</dt>
                  <dd><ShortValue field={f} value={item.data[f.key]} /></dd>
                </div>
              ))}
            </dl>
          )}
          {template.kind === "birthday" && typeof item.data.date === "string" && <Birthday date={item.data.date} />}
          {url && /^https?:\/\//.test(url) && (
            <a href={url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-8 max-w-full items-center gap-1.5 text-sm underline underline-offset-4">
              <span className="truncate">{url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</span><ExternalLink className="size-4 flex-none" aria-hidden />
            </a>
          )}
          {item.hasSecret && <Secret id={item.id} />}
        </div>
        <div className="-mr-1 flex flex-none justify-end max-sm:-mb-2 max-sm:basis-full">
          <button className="icon-btn" aria-label={`Изменить: ${item.title}`} onClick={() => setEditing(true)}><Pencil className="size-5" aria-hidden /></button>
          <button className="icon-btn" aria-label={`Удалить: ${item.title}`} onClick={onDelete}><Trash2 className="size-5" aria-hidden /></button>
          {handle}
        </div>
      </div>
      {template.statuses && (
        <div className="mt-3">
          <StatusPicker
            statuses={template.statuses} value={statusOf(item.data)} label={`Состояние: ${item.title}`}
            onChange={(status) => {
              const data = { ...item.data, status };
              onPatch(item, { data, done: status === "done" }, () => api(`items/${item.id}`, "PATCH", { data }));
            }}
          />
        </div>
      )}
      {template.kind === "habit" && <Habit item={item} onPatch={onPatch} />}
      {long.map((f) => <LongValue key={f.key} field={f} value={item.data[f.key]} />)}
      {gallery.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {gallery.map((i) => (
            <div key={i.id} className="relative">
              <Picture id={i.id} title={item.title} className="size-28" />
              <MainButton imageId={i.id} title={item.title} className="absolute right-1 top-1" onSaved={onSaved} />
            </div>
          ))}
        </div>
      )}
      {notes}
    </li>
  );
}

export const hasValue = (v: unknown) => v !== undefined && v !== null && v !== "";
/** Fields shown under the entry rather than in its summary line. */
export const isLong = (f: Field) => ["textarea", "strings", "palette", "vaccines"].includes(f.type);

export function ShortValue({ field: f, value }: { field: Field; value: unknown }) {
  if (f.type === "date") return <>{formatDay(value as string)}</>;
  if (f.type === "rating") {
    return (
      <span role="img" aria-label={`${value} из 5`} className="flex h-5 items-center">
        {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`size-4 ${n <= (value as number) ? "fill-current" : "opacity-30"}`} aria-hidden />)}
      </span>
    );
  }
  if (f.type === "progress") {
    return (
      <span className="flex h-5 items-center gap-2">
        <span className="h-2 w-28 overflow-hidden rounded-full bg-sunken pressed"><span className="block h-full bg-action" style={{ width: `${value}%` }} /></span>
        {String(value)}%
      </span>
    );
  }
  if (f.type === "number") {
    // A year must not get a thousands separator
    return <>{f.key === "year" ? String(value) : (value as number).toLocaleString("ru")}{f.suffix && ` ${f.suffix}`}</>;
  }
  return <>{String(value)}</>;
}

export function LongValue({ field: f, value }: { field: Field; value: unknown }) {
  if (f.type === "vaccines") {
    return (
      <div className="mt-5">
        <h2 className="mb-2 font-semibold">{f.label}</h2>
        <ul className="grid gap-2">
          {(value as Vaccine[]).map((v, i) => (
            <li key={i} className="rounded-2xl bg-sunken px-4 py-3">
              <p className="break-words font-medium">{v.name}</p>
              {(v.date || v.next) && (
                <p className="flex flex-wrap gap-x-4 text-sm text-muted">
                  {v.date && <span>Сделана: {formatDay(v.date)}</span>}
                  {v.next && <span>Следующая: {formatDay(v.next)}</span>}
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (f.type === "strings") {
    return (
      <div className="mt-3 grid gap-2">
        {(value as string[]).map((q, i) => <blockquote key={i} className="whitespace-pre-wrap rounded-2xl bg-sunken px-4 py-3">«{q}»</blockquote>)}
      </div>
    );
  }
  if (f.type === "palette") {
    return (
      <div className="mt-3 flex flex-wrap overflow-hidden rounded-2xl">
        {(value as string[]).map((c, i) => (
          <button key={i} onClick={() => copy(c.toUpperCase(), "Цвет")} aria-label={`Скопировать ${c.toUpperCase()}`} className="flex h-24 min-w-20 flex-1 items-end p-2" style={{ background: c }}>
            <span className="rounded-md bg-surface px-1.5 py-0.5 font-mono text-xs text-text">{c.toUpperCase()}</span>
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="mt-3">
      <p className="text-sm text-muted">{f.label}</p>
      <p className="whitespace-pre-wrap">{value as string}</p>
    </div>
  );
}

export function Picture({ id, title, className }: { id: string; title: string; className: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <div className={`grid place-items-center rounded-xl bg-sunken p-2 text-center text-xs text-muted ${className}`}>Изображение недоступно</div>;
  return (
    <a href={`/api/images/${id}`} target="_blank" rel="noopener" className={`block overflow-hidden rounded-xl ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- private file behind a signed redirect */}
      <img src={`/api/images/${id}`} alt={title} loading="lazy" onError={() => setFailed(true)} className="size-full object-cover" />
    </a>
  );
}

function Birthday({ date }: { date: string }) {
  const { inDays, age } = nextBirthday(date, toDay(new Date()));
  return (
    <p className="mt-2 inline-block rounded-lg bg-card raised px-2.5 py-1 text-sm font-semibold text-ink">
      {inDays === 0 ? "Сегодня" : inDays === 1 ? "Завтра" : `Через ${plural(inDays, "день", "дня", "дней")}`}
      {age > 0 && `, исполнится ${plural(age, "год", "года", "лет")}`}
    </p>
  );
}

function Habit({ item, onPatch }: { item: ItemDto; onPatch: Patch }) {
  const today = toDay(new Date());
  const checks = new Set(item.checks);
  const n = streak(checks, today);
  function toggle(day: string) {
    const checked = !checks.has(day);
    onPatch(
      item,
      { checks: checked ? [...item.checks, day] : item.checks.filter((d) => d !== day) },
      () => api(`items/${item.id}/checks`, "PUT", { day, checked }),
    );
  }
  return (
    <div className="mt-3">
      <div className="grid max-w-md grid-cols-7 gap-1.5">
        {[-6, -5, -4, -3, -2, -1, 0].map((o) => {
          const day = addDays(today, o);
          const on = checks.has(day);
          const weekday = new Date(`${day}T00:00:00Z`).toLocaleDateString("ru", { weekday: "short", timeZone: "UTC" });
          return (
            <button key={day} role="checkbox" aria-checked={on} aria-label={`${formatDay(day)}${o === 0 ? ", сегодня" : ""}`} onClick={() => toggle(day)}
              className={`grid h-14 place-items-center content-center rounded-xl text-xs ${on ? "bg-action text-on-action" : "bg-sunken"} ${o === 0 ? "ring-2 ring-text" : ""}`}>
              <span>{weekday}</span>
              {on ? <Check className="size-5" strokeWidth={3} aria-hidden /> : <span className="text-base font-semibold">{Number(day.slice(8))}</span>}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-sm text-muted">{n > 0 ? `Серия: ${plural(n, "день", "дня", "дней")} подряд` : "Отметьте день, чтобы начать серию"}</p>
    </div>
  );
}

function Secret({ id }: { id: string }) {
  const [value, setValue] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // A revealed password hides itself again
  useEffect(() => {
    if (value === null) return;
    const t = setTimeout(() => setValue(null), 30_000);
    return () => clearTimeout(t);
  }, [value]);

  async function load(): Promise<string | null> {
    if (value !== null) return value;
    setBusy(true);
    try {
      return (await api<{ secret: string }>(`items/${id}/secret`)).secret;
    } catch (e) {
      toast.error((e as Error).message);
      return null;
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-1 flex items-center">
      <span className="min-w-0 break-all font-mono text-sm">{value ?? "••••••••"}</span>
      <button className="icon-btn" disabled={busy} aria-label={value === null ? "Показать пароль" : "Скрыть пароль"} onClick={async () => setValue(value === null ? await load() : null)}>
        {value === null ? <Eye className="size-5" aria-hidden /> : <EyeOff className="size-5" aria-hidden />}
      </button>
      <button className="icon-btn" disabled={busy} aria-label="Скопировать пароль" onClick={async () => {
        const s = await load();
        if (s !== null) await copy(s, "Пароль");
      }}>
        <Copy className="size-5" aria-hidden />
      </button>
    </div>
  );
}
