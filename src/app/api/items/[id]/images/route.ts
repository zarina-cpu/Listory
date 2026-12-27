import { randomUUID } from "node:crypto";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { itemImages } from "@/db/schema";
import { HttpError, ownItem, route } from "@/lib/server/api";
import { sniffImage } from "@/lib/server/images";
import { putImage, removeImages } from "@/lib/server/storage";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PER_ITEM = 10;

export const POST = route<{ id: string }>(async ({ req, params, userId }) => {
  const { item } = await ownItem(params.id, userId);
  const tooBig = new HttpError(413, "Изображение больше 5 МБ");
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES + 10_000) throw tooBig;
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "Выберите изображение");
  if (file.size > MAX_BYTES) throw tooBig;

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) throw new HttpError(415, "Подходят только JPEG, PNG и WebP");
  const [{ n }] = await db.select({ n: count() }).from(itemImages).where(eq(itemImages.itemId, item.id));
  if (n >= MAX_PER_ITEM) throw new HttpError(400, `У записи может быть до ${MAX_PER_ITEM} изображений`);

  const key = `${userId}/${item.id}/${randomUUID()}.${kind.ext}`;
  await putImage(key, bytes, kind.type);
  try {
    const [row] = await db.insert(itemImages).values({ itemId: item.id, userId, key }).returning({ id: itemImages.id });
    return Response.json(row, { status: 201 });
  } catch (e) {
    await removeImages([key]);
    throw e;
  }
});
