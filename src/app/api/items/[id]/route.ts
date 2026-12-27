import { eq } from "drizzle-orm";
import { db } from "@/db";
import { itemImages, items } from "@/db/schema";
import { body, ok, ownItem, route, secretContext } from "@/lib/server/api";
import { encryptSecret } from "@/lib/server/secrets";
import { removeImages } from "@/lib/server/storage";
import { getTemplate, hasSecret, statusOf } from "@/lib/templates";
import { dataSchema, itemUpdate } from "@/lib/validation";

type P = { id: string };

export const PATCH = route<P>(async ({ req, params, userId }) => {
  const { item, template: templateId } = await ownItem(params.id, userId);
  const template = getTemplate(templateId);
  const { data, secret, ...rest } = await body(req, itemUpdate);
  const parsed = data === undefined ? undefined : dataSchema(template).parse(data);
  await db
    .update(items)
    .set({
      ...rest,
      ...(parsed && { data: parsed }),
      // `done` follows the status, so counters work the same for every list
      ...(parsed && template.statuses && { done: statusOf(parsed) === "done" }),
      // undefined keeps the stored password, null or "" removes it
      ...(secret !== undefined &&
        hasSecret(template) && {
          secret: secret ? encryptSecret(secret, secretContext(userId, item.id)) : null,
        }),
      updatedAt: new Date(),
    })
    .where(eq(items.id, item.id));
  return ok();
});

export const DELETE = route<P>(async ({ params, userId }) => {
  const { item } = await ownItem(params.id, userId);
  const keys = await db.select({ key: itemImages.key }).from(itemImages).where(eq(itemImages.itemId, item.id));
  await db.delete(items).where(eq(items.id, item.id));
  await removeImages(keys.map((k) => k.key));
  return ok();
});
