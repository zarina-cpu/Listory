import { Suspense } from "react";
import { AppView } from "@/components/app-view";

// One static page for the whole app: the open list lives in ?list=…, so the offline shell covers every list.
export default function Page() {
  return (
    <Suspense>
      <AppView />
    </Suspense>
  );
}
