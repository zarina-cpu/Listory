"use client";

import {
  closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors,
} from "@dnd-kit/core";
import {
  arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { useId } from "react";

type Row = { id: string; title: string };

export function SortableArea<T extends Row>({
  rows, onReorder, children,
}: { rows: T[]; onReorder: (rows: T[]) => void; children: React.ReactNode }) {
  const id = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const name = (x: string | number) => rows.find((r) => r.id === x)?.title ?? "";
  const place = (x: string | number) => rows.findIndex((r) => r.id === x) + 1;

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    onReorder(arrayMove(rows, place(active.id) - 1, place(over.id) - 1));
  }
  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: {
          draggable: "Нажмите пробел, чтобы взять, стрелки, чтобы переместить, пробел, чтобы отпустить, Escape для отмены.",
        },
        announcements: {
          onDragStart: ({ active }) => `Взято: ${name(active.id)}`,
          onDragOver: ({ active, over }) => (over ? `${name(active.id)}: место ${place(over.id)} из ${rows.length}` : ""),
          onDragEnd: ({ active, over }) => (over ? `${name(active.id)} теперь на месте ${place(over.id)}` : "Отменено"),
          onDragCancel: () => "Перемещение отменено",
        },
      }}
    >
      <SortableContext items={rows} strategy={rectSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

/** Gives the row its drag handle; only the handle starts a drag, so scrolling by touch keeps working. */
export function useSortableRow(id: string, title: string, disabled: boolean) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
  const handle = disabled ? null : (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label={`Переместить: ${title}`}
      className="icon-btn relative z-10 cursor-grab touch-none active:cursor-grabbing"
    >
      <GripVertical className="size-5" aria-hidden />
    </button>
  );
  return {
    handle,
    row: {
      ref: setNodeRef,
      style: {
        transform: CSS.Translate.toString(transform),
        transition,
        zIndex: isDragging ? 20 : undefined,
        opacity: isDragging ? 0.85 : undefined,
      },
    },
  };
}
