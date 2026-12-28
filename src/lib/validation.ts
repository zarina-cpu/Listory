import { z } from "zod";
import { TEMPLATES, type Field, type Template } from "./templates";

/** Adds https:// when missing; returns null for anything that is not http(s). */
export function normalizeUrl(value: string): string | null {
  const raw = value.trim();
  const candidate = /^[a-z][a-z\d+.-]*:/i.test(raw) && !/^[^/:]+:\d+(\/|$)/.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export const isoDay = z.iso.date("Неверная дата");

function fieldSchema(f: Field): z.ZodType {
  switch (f.type) {
    case "number":
      return z.number(`${f.label}: нужно число`).min(0, `${f.label}: число не может быть меньше нуля`).max(1e9);
    case "rating":
      return z.number().int().min(1).max(5);
    case "progress":
      return z.number().int().min(0).max(100);
    case "date":
      return isoDay;
    case "time":
      return z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Неверное время");
    case "select":
      return z.enum(f.options as [string, ...string[]]);
    case "strings":
      return z.array(z.string().trim().min(1).max(5000)).max(200);
    case "vaccines":
      return z
        .array(
          z.object({
            name: z.string("Введите название прививки").trim().min(1, "Введите название прививки").max(300, "Название прививки слишком длинное"),
            date: isoDay.optional(),
            next: isoDay.optional(),
          }),
        )
        .max(200);
    case "palette":
      return z.array(z.string().regex(/^#[0-9a-f]{6}$/i, "Цвет нужен в виде #RRGGBB")).max(24);
    case "url":
      return z
        .string()
        .max(2000)
        .transform((v, ctx) => {
          const url = normalizeUrl(v);
          if (!url) {
            ctx.addIssue({ code: "custom", message: "Ссылка указана неверно" });
            return z.NEVER;
          }
          return url;
        });
    case "textarea":
      return z.string().max(20000);
    default:
      return z.string().max(500, `${f.label}: слишком длинный текст`);
  }
}

/** Schema of `items.data` for a template. Empty values are dropped, unknown keys stripped. */
export function dataSchema(template: Template) {
  const shape: Record<string, z.ZodType> = {};
  for (const f of template.fields) {
    if (f.type !== "secret") shape[f.key] = fieldSchema(f).optional();
  }
  if (template.statuses) shape.status = z.enum(template.statuses.map((s) => s.code) as [string, ...string[]]).optional();
  return z.preprocess((input) => {
    if (typeof input !== "object" || input === null) return {};
    return Object.fromEntries(
      Object.entries(input).filter(
        ([, v]) => v !== "" && v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0),
      ),
    );
  }, z.object(shape));
}

const title = z.string("Введите название").trim().min(1, "Введите название").max(300, "Название слишком длинное");

export const listCreate = z.object({
  template: z.enum(TEMPLATES.map((t) => t.id) as [string, ...string[]]),
  title,
  description: z.string().trim().max(2000).default(""),
  icon: z.string().regex(/^[a-z]{1,20}$/),
});
export const listUpdate = z.object({
  title: title.optional(),
  description: z.string().trim().max(2000).optional(),
  icon: z.string().regex(/^[a-z]{1,20}$/).optional(),
});

const secret = z.string().max(2000, "Пароль слишком длинный").nullable();
export const itemCreate = z.object({
  title,
  /** Becomes the first note of the entry. */
  note: z.string().max(20000).default(""),
  data: z.unknown(),
  secret: secret.optional(),
});
export const itemUpdate = z.object({
  title: title.optional(),
  done: z.boolean().optional(),
  data: z.unknown().optional(),
  secret: secret.optional(),
});

export const noteBody = z.object({
  text: z.string("Напишите заметку").trim().min(1, "Напишите заметку").max(20000, "Заметка слишком длинная"),
});

export const orderBody = z.object({ ids: z.array(z.uuid()).min(1).max(5000) });
export const checkBody = z.object({ day: isoDay, checked: z.boolean() });

export const imageUpdate = z.object({ main: z.literal(true) });
