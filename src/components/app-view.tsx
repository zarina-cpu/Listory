"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";
import { Home } from "./home";
import { ListView } from "./list-view";

const subscribe = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

export function AppView() {
  const params = useSearchParams();
  const listId = params.get("list");
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  const open = useCallback((id: string | null, itemId?: string | null) => {
    window.history.pushState(null, "", id ? `/?list=${id}${itemId ? `&item=${itemId}` : ""}` : "/");
    window.scrollTo(0, 0);
  }, []);
  return (
    <>
      {!online && (
        <p role="status" className="flex items-center justify-center gap-2 bg-action px-4 py-2 text-sm text-on-action">
          <WifiOff className="size-4" aria-hidden />
          Нет интернета: можно смотреть открытые ранее списки, изменения недоступны
        </p>
      )}
      {listId ? <ListView key={listId} id={listId} itemId={params.get("item")} onBack={() => open(null)} onOpenItem={(itemId) => open(listId, itemId)} /> : <Home onOpen={open} />}
    </>
  );
}
