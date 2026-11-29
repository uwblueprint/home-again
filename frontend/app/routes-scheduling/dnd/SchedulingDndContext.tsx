"use client";

import { useId, useState, type ReactNode } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardCode,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core";

import type { DragStopData, DropDayData, StopMove } from "./types";

/**
 * Arrow keys jump the dragged stop to the next day column (left / right)
 * instead of nudging it a few pixels. Blocked days are disabled droppables,
 * so they're never landed on.
 */
export const dayKeyboardCoordinates: KeyboardCoordinateGetter = (
  event,
  {
    context: {
      active,
      over,
      droppableRects,
      droppableContainers,
      collisionRect,
    },
  }
) => {
  const direction =
    event.code === KeyboardCode.Right || event.code === KeyboardCode.Down
      ? 1
      : event.code === KeyboardCode.Left || event.code === KeyboardCode.Up
        ? -1
        : 0;
  if (!direction || !active || !collisionRect) return undefined;

  event.preventDefault();

  // Measure from the day the stop is over, so each press moves one column.
  const overRect = over ? droppableRects.get(over.id) : undefined;
  const from = overRect ?? collisionRect;
  const center = from.left + from.width / 2;

  let next:
    | { rect: { left: number; top: number; width: number }; center: number }
    | undefined;
  for (const container of droppableContainers.getEnabled()) {
    const rect = droppableRects.get(container.id);
    if (!rect) continue;
    const candidateCenter = rect.left + rect.width / 2;
    const ahead =
      direction > 0
        ? candidateCenter > center + 1
        : candidateCenter < center - 1;
    const closer =
      !next ||
      Math.abs(candidateCenter - center) < Math.abs(next.center - center);
    if (ahead && closer) next = { rect, center: candidateCenter };
  }
  if (!next) return undefined;

  return {
    x: next.center - collisionRect.width / 2,
    y: next.rect.top,
  };
};

/**
 * Mouse and touch drop on the column under the pointer, and nowhere else: a
 * drop over a blocked day (a disabled droppable) or the gaps between columns
 * does nothing. Keyboard drags have no pointer, so they use the closest
 * column to the moved card.
 */
const collisionDetection: CollisionDetection = (args) =>
  args.pointerCoordinates ? pointerWithin(args) : closestCenter(args);

const stopLabel = (data: unknown) =>
  (data as DragStopData | undefined)?.label ?? "stop";
const dayLabel = (data: unknown) =>
  (data as DropDayData | undefined)?.label ?? "day";

const announcements: Announcements = {
  onDragStart: ({ active }) =>
    `Picked up ${stopLabel(active.data.current)}. Use the arrow keys to move between days, space to drop, or escape to cancel.`,
  onDragOver: ({ active, over }) =>
    over
      ? `${stopLabel(active.data.current)} is over ${dayLabel(over.data.current)}.`
      : `${stopLabel(active.data.current)} is not over a day.`,
  onDragEnd: ({ active, over }) =>
    over
      ? `Dropped ${stopLabel(active.data.current)} on ${dayLabel(over.data.current)}.`
      : `Dropped ${stopLabel(active.data.current)}. It wasn't moved.`,
  onDragCancel: ({ active }) =>
    `Cancelled. ${stopLabel(active.data.current)} wasn't moved.`,
};

type SchedulingDndContextProps = {
  children: ReactNode;
  /**
   * Called when a stop is dropped on a different, unblocked day. `from` is
   * null when it came from the To Schedule panel.
   */
  onMoveStop: (move: StopMove) => void;
  /** What follows the pointer while dragging, e.g. a lifted Stop Card. */
  renderOverlay?: (stopId: string) => ReactNode;
};

/**
 * The drag-and-drop context for the Scheduling page. Stops (useDraggableStop)
 * drag onto days (useDroppableDay) with the mouse, touch or keyboard, and
 * blocked days refuse drops.
 */
export function SchedulingDndContext({
  children,
  onMoveStop,
  renderOverlay,
}: SchedulingDndContextProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  // dnd-kit's own ids come from a global counter, so the server and client
  // render different aria-describedby values. A React id keeps them in step.
  const contextId = useId();

  const sensors = useSensors(
    // A few pixels of movement before a drag starts, so clicks still work.
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: dayKeyboardCoordinates })
  );

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveId(String(active.id));
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    const stop = active.data.current as DragStopData | undefined;
    const day = over?.data.current as DropDayData | undefined;
    if (!stop || !day || day.blocked || day.dayId === stop.from) return;
    onMoveStop({ stopId: stop.stopId, from: stop.from, to: day.dayId });
  };

  return (
    <DndContext
      id={contextId}
      sensors={sensors}
      collisionDetection={collisionDetection}
      accessibility={{ announcements }}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      {children}
      {renderOverlay ? (
        <DragOverlay dropAnimation={null}>
          {activeId ? renderOverlay(activeId) : null}
        </DragOverlay>
      ) : null}
    </DndContext>
  );
}
