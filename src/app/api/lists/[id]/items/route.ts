import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { itemNotes, items } from "@/db/schema";
import { body, ownList, route, secretContext } from "@/lib/server/api";
import { encryptSecret } from "@/lib/server/secrets";
import { getTemplate, hasSecret, statusOf } from "@/lib/templates";
import { dataSchema, itemCreate } from "@/lib/validation";

export const POST = route<{ id: string }>(async ({ req, params, userId }) => {
  const list = await ownList(params.id, userId);
  const template = getTemplate(list.template);
  const input = await body(req, itemCreate);
  const id = randomUUID();
  const data = dataSchema(template).parse(input.data);
  const note = input.note.trim();
  await db.transaction(async (tx) => {
    await tx.insert(items).values({
      id,
      listId: list.id,
      userId,
      title: input.title,
      data,
      done: !!template.statuses && statusOf(data) === "done",
      secret: input.secret && hasSecret(template) ? encryptSecret(input.secret, secretContext(userId, id)) : null,
      position: sql`(select coalesce(min(position), 1) - 1 from items where list_id = ${list.id})`,
    });
    if (note) await tx.insert(itemNotes).values({ itemId: id, userId, text: note });
  });
  return Response.json({ id }, { status: 201 });
});
