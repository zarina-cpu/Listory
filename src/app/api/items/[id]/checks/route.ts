import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { habitChecks } from "@/db/schema";
import { body, HttpError, ok, ownItem, route } from "@/lib/server/api";
import { checkBody } from "@/lib/validation";

export const PUT = route<{ id: string }>(async ({ req, params, userId }) => {
  const { item, template } = await ownItem(params.id, userId);
  if (template !== "habits") throw new HttpError(400, "Отметки по дням есть только у привычек");
  const { day, checked } = await body(req, checkBody);
  if (checked) {
    await db.insert(habitChecks).values({ itemId: item.id, userId, day }).onConflictDoNothing();
  } else {
    await db.delete(habitChecks).where(and(eq(habitChecks.itemId, item.id), eq(habitChecks.day, day)));
  }
  return ok();
});
