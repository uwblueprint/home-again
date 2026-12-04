"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";

import type { DayId, DragStopData, DropDayData } from "./types";

type UseDraggableStopOptions = {
  stopId: string;
  label: string;
  from: DayId | null;
  disabled?: boolean;
};

/**
 * Makes a stop draggable. Spread `dragProps` onto the Stop Card (it takes a
 * ref and passes the rest to its root element). While dragging, a lifted copy
 * follows the pointer in the overlay (StopCard with `isDragging`) and the
 * card left in place should be dimmed by the caller, e.g. with
 * `className={cn(isDragging && "opacity-40")}`. Don't pass `isDragging` to
 * the in-place StopCard, or both cards look lifted.
 */
export function useDraggableStop({
  stopId,
  label,
  from,
  disabled = false,
}: UseDraggableStopOptions) {
  const data: DragStopData = { type: "stop", stopId, label, from };
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: stopId,
    data,
    disabled,
  });

  return {
    isDragging,
    dragProps: {
      ref: setNodeRef,
      ...attributes,
      ...listeners,
      "aria-roledescription": "draggable stop",
    },
  };
}

type UseDroppableDayOptions = {
  dayId: DayId;
  label: string;
  /** Blocked days refuse drops. */
  blocked?: boolean;
};

/**
 * Makes a day accept dropped stops. Attach `setNodeRef` to the column (or
 * DropZone) and use `isOver` to highlight it. Blocked days are disabled, so
 * they never report `isOver` and are skipped by keyboard dragging.
 */
export function useDroppableDay({
  dayId,
  label,
  blocked = false,
}: UseDroppableDayOptions) {
  const data: DropDayData = { type: "day", dayId, label, blocked };
  const { setNodeRef, isOver } = useDroppable({
    id: `day:${dayId}`,
    data,
    disabled: blocked,
  });
  return { setNodeRef, isOver: isOver && !blocked };
}
