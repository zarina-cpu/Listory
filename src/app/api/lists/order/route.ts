import { sql } from "drizzle-orm";
import { db } from "@/db";
import { body, ok, route } from "@/lib/server/api";
import { orderBody } from "@/lib/validation";

export const PUT = route(async ({ req, userId }) => {
  const { ids } = await body(req, orderBody);
  await db.execute(sql`
    update lists set position = o.n
    from unnest(${sql.param(ids)}::uuid[]) with ordinality as o(id, n)
    where lists.id = o.id and lists.user_id = ${userId}`);
  return ok();
});
