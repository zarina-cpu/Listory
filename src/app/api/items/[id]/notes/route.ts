import { db } from "@/db";
import { itemNotes } from "@/db/schema";
import { body, ownItem, route } from "@/lib/server/api";
import { noteBody } from "@/lib/validation";

export const POST = route<{ id: string }>(async ({ req, params, userId }) => {
  const { item } = await ownItem(params.id, userId);
  const { text } = await body(req, noteBody);
  const [note] = await db.insert(itemNotes).values({ itemId: item.id, userId, text }).returning({ id: itemNotes.id });
  return Response.json(note, { status: 201 });
});
