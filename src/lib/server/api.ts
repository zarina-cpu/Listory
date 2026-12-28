import "server-only";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { itemNotes, items, lists } from "@/db/schema";
import { auth } from "@/lib/auth/server";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Ctx<P> = { req: Request; params: P; userId: string };

/** Wraps a handler with the session check, same-origin check and error mapping. */
export function route<P = Record<string, never>>(fn: (ctx: Ctx<P>) => Promise<Response>) {
  return async (req: Request, { params }: { params: Promise<P> }): Promise<Response> => {
    try {
      const origin = req.headers.get("origin");
      if (req.method !== "GET" && origin && new URL(origin).host !== req.headers.get("host")) {
        throw new HttpError(403, "Запрос с другого сайта отклонён");
      }
      const { data: session } = await auth.getSession();
      if (!session?.user) throw new HttpError(401, "Войдите в аккаунт");
      const res = await fn({ req, params: await params, userId: session.user.id });
      if (!res.headers.has("cache-control")) res.headers.set("cache-control", "private, no-store");
      return res;
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      if (e instanceof z.ZodError) {
        return Response.json({ error: e.issues[0]?.message ?? "Проверьте данные" }, { status: 400 });
      }
      console.error("API error", req.method, new URL(req.url).pathname, e instanceof Error ? e.name : "");
      if (process.env.NODE_ENV !== "production") console.error(e instanceof Error ? e.message : e);
      return Response.json({ error: "Ошибка сервера. Попробуйте ещё раз" }, { status: 500 });
    }
  };
}

export async function body<T extends z.ZodType>(req: Request, schema: T): Promise<z.output<T>> {
  const json = await req.json().catch(() => {
    throw new HttpError(400, "Неверный запрос");
  });
  return schema.parse(json);
}

export const ok = () => Response.json({ ok: true });

const uuid = z.uuid();
const checkId = (id: string) => {
  if (!uuid.safeParse(id).success) throw new HttpError(404, "Не найдено");
};

export async function ownList(id: string, userId: string) {
  checkId(id);
  const [list] = await db.select().from(lists).where(and(eq(lists.id, id), eq(lists.userId, userId)));
  if (!list) throw new HttpError(404, "Список не найден");
  return list;
}

export async function ownItem(id: string, userId: string) {
  checkId(id);
  const [row] = await db
    .select({ item: items, template: lists.template })
    .from(items)
    .innerJoin(lists, eq(lists.id, items.listId))
    .where(and(eq(items.id, id), eq(items.userId, userId)));
  if (!row) throw new HttpError(404, "Запись не найдена");
  return row;
}

export async function ownNote(id: string, userId: string) {
  checkId(id);
  const [note] = await db.select().from(itemNotes).where(and(eq(itemNotes.id, id), eq(itemNotes.userId, userId)));
  if (!note) throw new HttpError(404, "Заметка не найдена");
  return note;
}

export { checkId };
export const secretContext = (userId: string, itemId: string) => `${userId}:${itemId}`;
