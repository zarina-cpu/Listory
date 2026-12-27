import { HttpError, ownItem, route, secretContext } from "@/lib/server/api";
import { decryptSecret } from "@/lib/server/secrets";

export const GET = route<{ id: string }>(async ({ params, userId }) => {
  const { item } = await ownItem(params.id, userId);
  if (!item.secret) throw new HttpError(404, "Пароль не сохранён");
  return Response.json({ secret: decryptSecret(item.secret, secretContext(userId, item.id)) });
});
