"use client";

import { useSyncExternalStore } from "react";

/**
 * Deleted entries stay hidden while "Вернуть" is offered; the request is sent once the offer ends.
 * If the page is closed earlier, the remaining deletions are flushed.
 */
let pending: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();
const EMPTY: ReadonlySet<string> = new Set();

function set(next: Set<string>) {
  pending = next;
  listeners.forEach((l) => l());
}
export function holdDelete(id: string) {
  set(new Set(pending).add(id));
}
/** Returns false when the id was already released, so a deletion is confirmed or undone only once. */
export function releaseDelete(id: string): boolean {
  if (!pending.has(id)) return false;
  const next = new Set(pending);
  next.delete(id);
  set(next);
  return true;
}
export const isHeld = (id: string) => pending.has(id);

export function usePendingDeletes() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => pending,
    () => EMPTY,
  );
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    for (const id of pending) fetch(`/api/items/${id}`, { method: "DELETE", keepalive: true }).catch(() => {});
  });
}
