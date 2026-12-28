import { eq } from "drizzle-orm";
import { db } from "@/db";
import { itemNotes } from "@/db/schema";
import { body, ok, ownNote, route } from "@/lib/server/api";
import { noteBody } from "@/lib/validation";

type P = { id: string };

export const PATCH = route<P>(async ({ req, params, userId }) => {
  const note = await ownNote(params.id, userId);
  const { text } = await body(req, noteBody);
  await db.update(itemNotes).set({ text, updatedAt: new Date() }).where(eq(itemNotes.id, note.id));
  return ok();
});

export const DELETE = route<P>(async ({ params, userId }) => {
  const note = await ownNote(params.id, userId);
  await db.delete(itemNotes).where(eq(itemNotes.id, note.id));
  return ok();
});
