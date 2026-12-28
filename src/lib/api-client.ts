"use client";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export const DATA_CACHE = "listory-data-v2";

/** Removes everything the offline cache knows about the account. */
export async function clearOfflineData() {
  if ("caches" in window) await caches.delete(DATA_CACHE);
}

export async function api<T = { ok: true }>(path: string, method = "GET", payload?: unknown): Promise<T> {
  const isForm = payload instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`/api/${path}`, {
      method,
      headers: payload && !isForm ? { "content-type": "application/json" } : undefined,
      body: isForm ? payload : payload ? JSON.stringify(payload) : undefined,
    });
  } catch {
    throw new ApiError("Нет связи. Проверьте интернет и попробуйте ещё раз", 0);
  }
  if (res.status === 401) {
    await clearOfflineData();
    window.location.href = "/auth/sign-in";
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(json?.error ?? "Не получилось. Попробуйте ещё раз", res.status);
  return json as T;
}
