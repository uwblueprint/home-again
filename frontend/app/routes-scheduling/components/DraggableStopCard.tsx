"use client";

import type { ReactNode } from "react";

import { cn } from "@/common/lib/utils";

import { useDraggableStop, type DayId } from "../dnd";

import { StopCard, type StopCardStop } from "./StopCard";

type DraggableStopCardProps = {
  stop: StopCardStop;
  /** The day it's on, or null in the To Schedule panel. */
  from: DayId | null;
  /** Passed to StopCard, e.g. "Moved from Mon • needs a route". */
  note?: ReactNode;
  className?: string;
};

/**
 * A Stop Card that can be dragged onto a day. Must be inside a
 * SchedulingDndContext. While dragging, it stays in place dimmed and the
 * context's overlay shows the lifted card.
 */
export function DraggableStopCard({
  stop,
  from,
  note,
  className,
}: DraggableStopCardProps) {
  const { dragProps, isDragging } = useDraggableStop({
    stopId: stop.id,
    label: stop.donorName,
    from,
  });

  return (
    <StopCard
      stop={stop}
      note={note}
      {...dragProps}
      className={cn(
        "cursor-grab touch-manipulation outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        isDragging && "opacity-40",
        className
      )}
    />
  );
}
