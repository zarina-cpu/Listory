import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { items, lists } from "@/db/schema";
import { body, route } from "@/lib/server/api";
import { listCreate } from "@/lib/validation";

export const GET = route(async ({ userId }) => {
  const rows = await db
    .select({
      id: lists.id,
      template: lists.template,
      title: lists.title,
      description: lists.description,
      icon: lists.icon,
      position: lists.position,
      itemCount: sql<number>`count(${items.id})::int`,
      doneCount: sql<number>`(count(${items.id}) filter (where ${items.done}))::int`,
    })
    .from(lists)
    .leftJoin(items, eq(items.listId, lists.id))
    .where(eq(lists.userId, userId))
    .groupBy(lists.id)
    .orderBy(asc(lists.position), desc(lists.createdAt));
  return Response.json(rows);
});

export const POST = route(async ({ req, userId }) => {
  const input = await body(req, listCreate);
  const [list] = await db
    .insert(lists)
    .values({
      ...input,
      userId,
      position: sql`(select coalesce(min(position), 1) - 1 from lists where user_id = ${userId})`,
    })
    .returning({ id: lists.id });
  return Response.json(list, { status: 201 });
});
