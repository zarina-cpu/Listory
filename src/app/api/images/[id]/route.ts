import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { itemImages } from "@/db/schema";
import { checkId, HttpError, ok, route } from "@/lib/server/api";
import { imageUrl, removeImages } from "@/lib/server/storage";

type P = { id: string };

async function ownImage(id: string, userId: string) {
  checkId(id);
  const [image] = await db
    .select()
    .from(itemImages)
    .where(and(eq(itemImages.id, id), eq(itemImages.userId, userId)));
  if (!image) throw new HttpError(404, "Изображение не найдено");
  return image;
}

export const GET = route<P>(async ({ params, userId }) => {
  const image = await ownImage(params.id, userId);
  return new Response(null, {
    status: 302,
    headers: { location: await imageUrl(image.key), "cache-control": "private, max-age=1800" },
  });
});

export const DELETE = route<P>(async ({ params, userId }) => {
  const image = await ownImage(params.id, userId);
  await db.delete(itemImages).where(eq(itemImages.id, image.id));
  await removeImages([image.key]);
  return ok();
});
