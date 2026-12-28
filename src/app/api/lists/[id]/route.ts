import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { habitChecks, itemImages, itemNotes, items, lists } from "@/db/schema";
import { body, ok, ownList, route } from "@/lib/server/api";
import { removeImages } from "@/lib/server/storage";
import type { ListDetail } from "@/lib/types";
import { listUpdate } from "@/lib/validation";

type P = { id: string };

export const GET = route<P>(async ({ params, userId }) => {
  const list = await ownList(params.id, userId);
  const rows = await db
    .select()
    .from(items)
    .where(eq(items.listId, list.id))
    .orderBy(asc(items.position), desc(items.createdAt));
  const ids = rows.map((r) => r.id);
  const [notes, images, checks] = ids.length
    ? await Promise.all([
        db.select().from(itemNotes).where(inArray(itemNotes.itemId, ids)).orderBy(desc(itemNotes.createdAt)),
        db.select().from(itemImages).where(inArray(itemImages.itemId, ids)).orderBy(sql`${itemImages.mainAt} desc nulls last`, asc(itemImages.createdAt)),
        list.template === "habits"
          ? db.select().from(habitChecks).where(inArray(habitChecks.itemId, ids))
          : Promise.resolve([]),
      ])
    : [[], [], []];
  const notesBy = Map.groupBy(notes, (n) => n.itemId);
  const imagesBy = Map.groupBy(images, (i) => i.itemId);
  const checksBy = Map.groupBy(checks, (c) => c.itemId);

  const result: ListDetail = {
    list: {
      id: list.id,
      template: list.template,
      title: list.title,
      description: list.description,
      icon: list.icon,
      position: list.position,
    },
    items: rows.map((r) => ({
      id: r.id,
      title: r.title,
      done: r.done,
      position: r.position,
      data: r.data,
      hasSecret: r.secret !== null,
      notes: (notesBy.get(r.id) ?? []).map((n) => ({ id: n.id, text: n.text, createdAt: n.createdAt.toISOString() })),
      images: (imagesBy.get(r.id) ?? []).map((i) => ({ id: i.id })),
      checks: (checksBy.get(r.id) ?? []).map((c) => c.day),
    })),
  };
  return Response.json(result);
});

export const PATCH = route<P>(async ({ req, params, userId }) => {
  const list = await ownList(params.id, userId);
  const input = await body(req, listUpdate);
  await db
    .update(lists)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(lists.id, list.id));
  return ok();
});

export const DELETE = route<P>(async ({ params, userId }) => {
  const list = await ownList(params.id, userId);
  const keys = await db
    .select({ key: itemImages.key })
    .from(itemImages)
    .innerJoin(items, eq(items.id, itemImages.itemId))
    .where(eq(items.listId, list.id));
  await db.delete(lists).where(and(eq(lists.id, list.id), eq(lists.userId, userId)));
  await removeImages(keys.map((k) => k.key));
  return ok();
});
