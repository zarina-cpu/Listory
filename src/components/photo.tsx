"use client";

import { useMutation } from "@tanstack/react-query";
import { ImagePlus, Star } from "lucide-react";
import { type ReactNode, useRef } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";

export const PHOTO_TYPES = "image/jpeg,image/png,image/webp";
const MAX_BYTES = 5 * 1024 * 1024;

/** Says why a file cannot be used; the server checks the same again. */
export function photoProblem(file: File): string | null {
  if (!PHOTO_TYPES.split(",").includes(file.type)) return `${file.name}: подходят только JPEG, PNG и WebP`;
  if (file.size > MAX_BYTES) return `${file.name}: больше 5 МБ`;
  return null;
}

export function uploadPhoto(itemId: string, file: File) {
  const form = new FormData();
  form.set("file", file);
  return api<{ id: string }>(`items/${itemId}/images`, "POST", form);
}

export const makeMain = (imageId: string) => api(`images/${imageId}`, "PATCH", { main: true });

/** Empty place for a photo: a click picks a file and stores it right away. */
export function PhotoSlot({
  itemId, title, className, onSaved, children,
}: { itemId: string; title: string; className: string; onSaved: () => Promise<unknown>; children?: ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useMutation({
    mutationFn: (file: File) => uploadPhoto(itemId, file),
    onSuccess: onSaved,
    onError: (e) => toast.error(e.message),
  });
  return (
    <>
      <input
        ref={input} type="file" accept={PHOTO_TYPES} hidden aria-label={`Файл фото: ${title}`}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          const problem = photoProblem(file);
          if (problem) toast.error(problem);
          else upload.mutate(file);
        }}
      />
      <button
        type="button" disabled={upload.isPending} aria-label={`Добавить фото: ${title}`} onClick={() => input.current?.click()}
        className={`flex flex-none flex-col items-center justify-center gap-1 rounded-xl bg-sunken text-xs text-muted pressed ${className}`}
      >
        {children ?? <ImagePlus className="size-6" aria-hidden />}
        <span>{upload.isPending ? "Загрузка…" : "Фото"}</span>
      </button>
    </>
  );
}

/** Puts a photo first. With `label` the button also says so in words. */
export function MainButton({
  imageId, title, label, className = "", onSaved,
}: { imageId: string; title: string; label?: boolean; className?: string; onSaved: () => Promise<unknown> }) {
  const choose = useMutation({
    mutationFn: () => makeMain(imageId),
    onSuccess: onSaved,
    onError: (e) => toast.error(e.message),
  });
  return (
    <button
      type="button" disabled={choose.isPending} title="Сделать главным" aria-label={`Сделать фото главным: ${title}`} onClick={() => choose.mutate()}
      className={label ? `btn btn-soft px-2! text-sm ${className}` : `grid size-9 place-items-center rounded-full bg-surface text-text ${className}`}
    >
      <Star className="size-4 flex-none" aria-hidden />{label && "Сделать главным"}
    </button>
  );
}
