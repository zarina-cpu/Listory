"use client";

import { useMutation } from "@tanstack/react-query";
import { Eye, EyeOff, ImagePlus, Plus, Star, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { type Field, statusOf, type Template, type Vaccine } from "@/lib/templates";
import type { ItemDto } from "@/lib/types";
import { makeMain, PHOTO_TYPES, photoProblem, uploadPhoto } from "./photo";
import { StatusPicker } from "./status-picker";

type Values = Record<string, unknown>;
type Picked = { file: File; url: string };

/** Creates an entry, or edits `item` when it is given. */
export function ItemForm({
  template, listId, item, onSaved, onCancel,
}: {
  template: Template; listId: string; item?: ItemDto; onSaved: () => Promise<unknown>; onCancel?: () => void;
}) {
  const [open, setOpen] = useState(!!item);
  const [title, setTitle] = useState(item?.title ?? "");
  const [note, setNote] = useState("");
  const [data, setData] = useState<Values>(item?.data ?? {});
  // undefined: the stored password was not touched
  const [secret, setSecret] = useState<string | undefined>();
  const [picked, setPicked] = useState<Picked[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  /** Id of a stored image or url of a picked one; null leaves the first as main. */
  const [main, setMain] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const save = useMutation({
    mutationFn: async () => {
      const payload = { title, data, secret };
      const id = item
        ? (await api(`items/${item.id}`, "PATCH", payload), item.id)
        : (await api<{ id: string }>(`lists/${listId}/items`, "POST", { ...payload, note })).id;
      // The entry is stored by now: an image problem must not make the user submit it twice.
      const problems: string[] = [];
      for (const imageId of removed) {
        await api(`images/${imageId}`, "DELETE").catch((e) => problems.push(e.message));
      }
      let mainId = kept.some((i) => i.id === main) ? main : null;
      for (const { file, url } of picked) {
        try {
          const image = await uploadPhoto(id, file);
          if (url === main) mainId = image.id;
        } catch (e) {
          problems.push(`${file.name}: ${(e as Error).message}`);
        }
      }
      if (mainId) await makeMain(mainId).catch((e) => problems.push(e.message));
      return problems;
    },
    onSuccess: async (problems) => {
      problems.forEach((p) => toast.error(`Запись сохранена, но не изображение. ${p}`));
      await onSaved();
      if (item) return onCancel?.();
      setTitle("");
      setNote("");
      setData({});
      setSecret(undefined);
      setPicked([]);
      setMain(null);
      titleRef.current?.focus();
    },
    onError: (e) => toast.error(e.message),
  });

  function pick(files: FileList | null) {
    const good: Picked[] = [];
    for (const file of files ?? []) {
      const problem = photoProblem(file);
      if (problem) toast.error(problem);
      else {
        const url = URL.createObjectURL(file);
        urls.current.push(url);
        good.push({ file, url });
      }
    }
    setPicked((p) => [...p, ...good]);
    if (fileRef.current) fileRef.current.value = "";
  }

  const kept = (item?.images ?? []).filter((i) => !removed.includes(i.id));
  const photoKeys = [...kept.map((i) => i.id), ...picked.map((p) => p.url)];
  const mainKey = main && photoKeys.includes(main) ? main : photoKeys[0];
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!save.isPending) save.mutate();
      }}
    >
      <div className="flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Название записи</span>
          <input ref={titleRef} className="field font-medium" value={title} onChange={(e) => setTitle(e.target.value)} onFocus={() => setOpen(true)}
            placeholder={template.prompt} required maxLength={300} autoFocus={!!item} />
        </label>
        {!open && <button className="btn btn-main"><Plus className="size-5" aria-hidden /><span className="max-sm:sr-only">Добавить</span></button>}
      </div>
      {open && (
        <>
          {template.statuses && (
            <StatusPicker statuses={template.statuses} value={statusOf(data)} onChange={(status) => setData((d) => ({ ...d, status }))} label="Состояние" />
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {template.fields.map((f) => (
              <FieldInput
                key={f.key}
                field={f}
                value={f.type === "secret" ? secret : data[f.key]}
                hasStored={item?.hasSecret}
                onChange={(v) => (f.type === "secret" ? setSecret(v as string) : setData((d) => ({ ...d, [f.key]: v })))}
              />
            ))}
          </div>
          {/* A saved entry has its own list of notes below this form */}
          {!item && (
            <label className="grid gap-1.5">
              <span className="text-sm font-medium">Заметка</span>
              <textarea className="field" rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={20000} />
            </label>
          )}
          {(kept.length > 0 || picked.length > 0) && (
            <ul className="flex flex-wrap gap-2">
              {kept.map((i) => (
                <Thumb key={i.id} src={`/api/images/${i.id}`} main={mainKey === i.id} onMain={() => setMain(i.id)} onRemove={() => setRemoved((r) => [...r, i.id])} />
              ))}
              {picked.map((p) => (
                <Thumb key={p.url} src={p.url} main={mainKey === p.url} onMain={() => setMain(p.url)} onRemove={() => setPicked((l) => l.filter((x) => x !== p))} />
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept={PHOTO_TYPES} multiple hidden aria-label="Файлы изображений" onChange={(e) => pick(e.target.files)} />
            <button type="button" className="btn btn-soft mr-auto" onClick={() => fileRef.current?.click()}>
              <ImagePlus className="size-5" aria-hidden />{template.id === "movies" ? "Постер" : template.kind === "pet" ? "Фотографии" : "Изображение"}
            </button>
            <button type="button" className="btn btn-soft" onClick={() => (onCancel ? onCancel() : setOpen(false))}>{item ? "Отмена" : "Свернуть"}</button>
            <button className="btn btn-main" disabled={save.isPending}>{save.isPending ? "Сохраняем…" : "Сохранить"}</button>
          </div>
        </>
      )}
    </form>
  );
}

function Thumb({ src, main, onMain, onRemove }: { src: string; main: boolean; onMain: () => void; onRemove: () => void }) {
  return (
    <li className="relative">
      {/* eslint-disable-next-line @next/next/no-img-element -- private or local file, the optimizer cannot read it */}
      <img src={src} alt="" className="size-24 rounded-xl object-cover" />
      <button type="button" title={main ? "Главное фото" : "Сделать главным"} aria-label="Главное фото" aria-pressed={main} onClick={onMain}
        className="absolute left-1 top-1 grid size-8 place-items-center rounded-full bg-surface text-text">
        <Star className={`size-4 ${main ? "fill-current" : ""}`} aria-hidden />
      </button>
      <button type="button" aria-label="Убрать изображение" onClick={onRemove} className="absolute right-1 top-1 grid size-8 place-items-center rounded-full bg-action text-on-action">
        <X className="size-4" aria-hidden />
      </button>
    </li>
  );
}

function FieldInput({
  field: f, value, onChange, hasStored,
}: { field: Field; value: unknown; onChange: (v: unknown) => void; hasStored?: boolean }) {
  const label = <span className="text-sm font-medium">{f.label}{f.suffix && `, ${f.suffix}`}</span>;
  const text = (value as string | undefined) ?? "";
  switch (f.type) {
    case "textarea":
      return (
        <label className="grid gap-1.5 col-span-full">{label}
          <textarea className="field" rows={4} value={text} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} maxLength={20000} />
        </label>
      );
    case "select":
      return (
        <label className="grid gap-1.5">{label}
          <select className="field" value={text} onChange={(e) => onChange(e.target.value)}>
            <option value="">Не выбрано</option>
            {f.options!.map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
      );
    case "number":
      return (
        <label className="grid gap-1.5">{label}
          <input className="field" type="number" min={0} step="any" inputMode="decimal" value={(value as number | undefined) ?? ""}
            onChange={(e) => onChange(e.target.value === "" ? undefined : e.target.valueAsNumber)} />
        </label>
      );
    case "progress":
      return (
        <label className="grid gap-1.5">
          <span className="text-sm font-medium">{f.label}: {(value as number | undefined) ?? 0}%</span>
          <input className="h-11 w-full accent-text" type="range" min={0} max={100} step={5} value={(value as number | undefined) ?? 0} onChange={(e) => onChange(e.target.valueAsNumber)} />
        </label>
      );
    case "rating":
      return (
        <fieldset className="grid gap-1.5">
          <legend className="mb-1.5 text-sm font-medium">{f.label}</legend>
          <div className="flex">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} className="icon-btn" aria-label={`${n} из 5`} aria-pressed={value === n} onClick={() => onChange(value === n ? undefined : n)}>
                <Star className={`size-6 ${n <= ((value as number) ?? 0) ? "fill-current" : ""}`} aria-hidden />
              </button>
            ))}
          </div>
        </fieldset>
      );
    case "strings":
      return <StringsInput field={f} value={(value as string[]) ?? []} onChange={onChange} />;
    case "palette":
      return <PaletteInput field={f} value={(value as string[]) ?? []} onChange={onChange} />;
    case "vaccines":
      return <VaccinesInput field={f} value={(value as Vaccine[]) ?? []} onChange={onChange} />;
    case "secret":
      return <SecretInput label={f.label} value={value as string | undefined} hasStored={!!hasStored} onChange={onChange} />;
    default:
      return (
        <label className="grid gap-1.5">{label}
          <input className="field" type={f.type === "date" || f.type === "time" ? f.type : "text"} inputMode={f.type === "url" ? "url" : undefined}
            autoComplete="off" value={text} placeholder={f.placeholder} max={f.type === "date" ? "9999-12-31" : undefined} onChange={(e) => onChange(e.target.value)} />
        </label>
      );
  }
}

function SecretInput({
  label, value, hasStored, onChange,
}: { label: string; value: string | undefined; hasStored: boolean; onChange: (v: string) => void }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="grid gap-1.5">
      <label className="grid gap-1.5">
        <span className="text-sm font-medium">{label}</span>
        <span className="relative">
          <input className="field pr-12!" type={visible ? "text" : "password"} autoComplete="new-password" value={value ?? ""}
            placeholder={hasStored && value === undefined ? "Сохранён, введите новый для замены" : ""} onChange={(e) => onChange(e.target.value)} maxLength={2000} />
          <button type="button" className="icon-btn absolute right-0 top-0" aria-label={visible ? "Скрыть пароль" : "Показать пароль"} onClick={() => setVisible(!visible)}>
            {visible ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
          </button>
        </span>
      </label>
      {hasStored && value === "" && <p className="justify-self-start rounded-lg bg-surface px-2 py-1 text-sm text-danger">Сохранённый пароль будет удалён</p>}
    </div>
  );
}

function StringsInput({ field: f, value, onChange }: { field: Field; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <fieldset className="col-span-full">
      <legend className="mb-1.5 text-sm font-medium">{f.label}</legend>
      <div className="grid gap-2">
        {value.map((s, i) => (
          <div key={i} className="flex gap-1">
            <textarea className="field" rows={2} aria-label={`${f.label}, ${i + 1}`} value={s} placeholder={f.placeholder} maxLength={5000} autoFocus={s === ""}
              onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
            <button type="button" className="icon-btn" aria-label={`Убрать: ${f.label}, ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}><X className="size-5" aria-hidden /></button>
          </div>
        ))}
        <button type="button" className="btn btn-soft justify-self-start" onClick={() => onChange([...value, ""])}><Plus className="size-5" aria-hidden />Добавить цитату</button>
      </div>
    </fieldset>
  );
}

function VaccinesInput({ field: f, value, onChange }: { field: Field; value: Vaccine[]; onChange: (v: Vaccine[]) => void }) {
  const set = (i: number, change: Partial<Vaccine>) => onChange(value.map((x, j) => (j === i ? { ...x, ...change } : x)));
  return (
    <fieldset className="col-span-full">
      <legend className="mb-1.5 text-sm font-medium">{f.label}</legend>
      <div className="grid gap-3">
        {value.map((v, i) => (
          <div key={i} className="grid items-end gap-3 rounded-2xl bg-sunken p-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
            <label className="grid gap-1.5"><span className="text-sm">Название</span>
              <input className="field" value={v.name} placeholder="От бешенства" required maxLength={300} autoFocus={v.name === ""} onChange={(e) => set(i, { name: e.target.value })} />
            </label>
            <label className="grid gap-1.5"><span className="text-sm">Сделана</span>
              <input className="field" type="date" max="9999-12-31" value={v.date ?? ""} onChange={(e) => set(i, { date: e.target.value || undefined })} />
            </label>
            <label className="grid gap-1.5"><span className="text-sm">Следующая</span>
              <input className="field" type="date" max="9999-12-31" value={v.next ?? ""} onChange={(e) => set(i, { next: e.target.value || undefined })} />
            </label>
            <button type="button" className="icon-btn justify-self-end" aria-label={`Убрать прививку ${v.name || i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}><X className="size-5" aria-hidden /></button>
          </div>
        ))}
        <button type="button" className="btn btn-soft justify-self-start" onClick={() => onChange([...value, { name: "" }])}><Plus className="size-5" aria-hidden />Добавить прививку</button>
      </div>
    </fieldset>
  );
}

function PaletteInput({ field: f, value, onChange }: { field: Field; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <fieldset className="col-span-full">
      <legend className="mb-1.5 text-sm font-medium">{f.label}</legend>
      <div className="flex flex-wrap items-center gap-3">
        {value.map((c, i) => (
          <div key={i} className="flex items-center rounded-xl bg-sunken pl-2">
            <input type="color" className="h-9 w-12" value={c} aria-label={`Цвет ${i + 1}`} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
            <span className="pl-2 font-mono text-sm">{c.toUpperCase()}</span>
            <button type="button" className="icon-btn" aria-label={`Убрать цвет ${c}`} onClick={() => onChange(value.filter((_, j) => j !== i))}><X className="size-4" aria-hidden /></button>
          </div>
        ))}
        {value.length < 24 && (
          <button type="button" className="btn btn-soft" onClick={() => onChange([...value, value.at(-1) ?? "#7f9aff"])}><Plus className="size-5" aria-hidden />Добавить цвет</button>
        )}
      </div>
    </fieldset>
  );
}
