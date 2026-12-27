"use client";

import { useEffect, useId, useRef } from "react";

/** Native modal: focus trap, Escape and focus return come from the browser. Mounted means open. */
export function Dialog({
  title, onClose, children, wide,
}: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={`w-[calc(100%-1.5rem)] overflow-hidden rounded-3xl bg-ground text-text ${wide ? "max-w-none" : "max-w-md"}`}
    >
      <div className="max-h-[92dvh] overflow-y-auto p-5 sm:p-7">
        <h2 id={id} className="mb-4 font-display text-xl font-semibold">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
