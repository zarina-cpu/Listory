import { sql } from "drizzle-orm";
import { db } from "@/db";
import { body, ok, ownList, route } from "@/lib/server/api";
import { orderBody } from "@/lib/validation";

export const PUT = route<{ id: string }>(async ({ req, params, userId }) => {
  const list = await ownList(params.id, userId);
  const { ids } = await body(req, orderBody);
  await db.execute(sql`
    update items set position = o.n
    from unnest(${sql.param(ids)}::uuid[]) with ordinality as o(id, n)
    where items.id = o.id and items.list_id = ${list.id} and items.user_id = ${userId}`);
  return ok();
});
