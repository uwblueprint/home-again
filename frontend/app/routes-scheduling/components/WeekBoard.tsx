"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { format, parseISO } from "date-fns";

import { Toast } from "@/common/components/feedback";
import { cn } from "@/common/lib/utils";

import { SchedulingDndContext, useDroppableDay, type StopMove } from "../dnd";

import { DayColumn } from "./DayColumn";
import { DraggableStopCard } from "./DraggableStopCard";
import { MoveStopDialog } from "./MoveStopDialog";
import { StopCard, type StopCardStop } from "./StopCard";

/** "Wed, Mar 25" from an ISO date, as in the Move Stop dialog and toast. */
const dayLabel = (date: string) => format(parseISO(date), "EEE, MMM d");

/** A stop on the board. `routeNumber` is set once it's on a route. */
export type BoardStop = StopCardStop & {
  date: string | null;
  routeNumber?: number | null;
  /** ISO date it was moved off a route from; shows "needs a route". */
  movedFrom?: string | null;
};

/** "Moved from Mon • needs a route" for a stop moved off its route. */
export function movedNote(stop: BoardStop): string | null {
  if (!stop.movedFrom || stop.routeNumber) return null;
  return `Moved from ${format(parseISO(stop.movedFrom), "EEE")} • needs a route`;
}

export type WeekBoardDay = {
  /** ISO date, e.g. "2026-03-23". */
  date: string;
  stops: BoardStop[];
  blocked?: boolean;
};

type ScheduleDndProviderProps = {
  /** Every stop that can be dragged: the week's stops and the queue. */
  stops: BoardStop[];
  /**
   * A stop was dropped on another unblocked day (after the Move Stop
   * dialog, if it was on a route). `from` is null for the To Schedule
   * queue. Return a promise to show the "Stop moved" toast only once it
   * resolves; a rejection shows nothing (the caller reports the error).
   */
  onMoveStop: (move: StopMove) => void | Promise<unknown>;
  children: ReactNode;
};

/**
 * Wraps the week board and the To Schedule panel so stops can be dragged
 * between them. Shows the lifted card while dragging, and the Move Stop
 * dialog when a stop that's already on a route is dropped on another day.
 * Cancel leaves the stop where it was; "Move stop" moves it and shows a
 * "Stop moved" toast in the bottom right.
 */
export function ScheduleDndProvider({
  stops,
  onMoveStop,
  children,
}: ScheduleDndProviderProps) {
  const [pending, setPending] = useState<{
    move: StopMove;
    stop: BoardStop;
  } | null>(null);
  const [moved, setMoved] = useState<{
    title: string;
    description: string;
  } | null>(null);
  // Stable, so the toast's auto-dismiss timer isn't restarted every render.
  const closeToast = useCallback((open: boolean) => {
    if (!open) setMoved(null);
  }, []);

  const findStop = (stopId: string) => stops.find((stop) => stop.id === stopId);

  const handleMove = (move: StopMove) => {
    const stop = findStop(move.stopId);
    if (stop && move.from && stop.routeNumber) {
      setPending({ move, stop });
      return;
    }
    onMoveStop(move);
  };

  return (
    <SchedulingDndContext
      onMoveStop={handleMove}
      renderOverlay={(stopId) => {
        const stop = findStop(stopId);
        return stop ? (
          <StopCard stop={stop} note={movedNote(stop)} isDragging />
        ) : null;
      }}
    >
      {children}
      {pending?.move.from && pending.stop.routeNumber ? (
        <MoveStopDialog
          open
          onOpenChange={(open) => {
            if (!open) setPending(null);
          }}
          donorName={pending.stop.donorName}
          fromDate={pending.move.from}
          toDate={pending.move.to}
          routeNumber={pending.stop.routeNumber}
          onConfirm={() => {
            const { move, stop } = pending;
            const { from } = move;
            if (!from) return;
            const fromLabel = dayLabel(from);
            const toLabel = dayLabel(move.to);
            Promise.resolve(onMoveStop(move)).then(
              () =>
                setMoved({
                  title: `Stop moved to ${toLabel}`,
                  description: `${stop.donorName} was removed from Route ${stop.routeNumber} on ${fromLabel} and now needs a route for ${toLabel}.`,
                }),
              // The caller shows the error; a failed move gets no toast.
              () => undefined
            );
          }}
        />
      ) : null}
      <Toast
        variant="default"
        position="bottom-right"
        open={moved !== null}
        onOpenChange={closeToast}
        title={moved?.title}
      >
        {moved?.description}
      </Toast>
    </SchedulingDndContext>
  );
}

type DroppableDayColumnProps = {
  day: WeekBoardDay;
  selected: boolean;
  onCreateRoutes?: (date: string) => void;
  onAddStops?: (date: string) => void;
};

function DroppableDayColumn({
  day,
  selected,
  onCreateRoutes,
  onAddStops,
}: DroppableDayColumnProps) {
  const { setNodeRef, isOver } = useDroppableDay({
    dayId: day.date,
    label: format(parseISO(day.date), "EEEE, MMMM d"),
    blocked: day.blocked,
  });

  return (
    <DayColumn
      ref={setNodeRef}
      date={day.date}
      stops={day.stops}
      selected={selected}
      blocked={day.blocked}
      isOver={isOver}
      onCreateRoutes={onCreateRoutes}
      onAddStops={onAddStops}
      renderStop={(stop) => (
        <DraggableStopCard stop={stop} from={day.date} note={movedNote(stop)} />
      )}
    />
  );
}

type WeekBoardProps = {
  /** The seven days of the week, Monday first. */
  days: WeekBoardDay[];
  /** Scrolled into view when it changes (e.g. a day pill was clicked). */
  selectedDate?: string | null;
  onCreateRoutes?: (date: string) => void;
  /** The add-stops flow (no To Schedule panel). */
  onAddStops?: (date: string) => void;
  className?: string;
};

/**
 * The row of seven Day Columns that scrolls sideways. Stops drag between
 * days and in from the To Schedule panel; blocked days refuse drops. Must be
 * inside a ScheduleDndProvider.
 */
export function WeekBoard({
  days,
  selectedDate,
  onCreateRoutes,
  onAddStops,
  className,
}: WeekBoardProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selectedDate) return;
    const column = scrollerRef.current?.querySelector<HTMLElement>(
      `[data-day="${selectedDate}"]`
    );
    column?.scrollIntoView?.({
      behavior: "smooth",
      block: "nearest",
      inline: "nearest",
    });
  }, [selectedDate]);

  return (
    <div
      ref={scrollerRef}
      className={cn(
        "flex min-h-0 gap-sm overflow-x-auto pb-xs [&>*]:min-h-0",
        className
      )}
    >
      {days.map((day) => (
        <DroppableDayColumn
          key={day.date}
          day={day}
          selected={day.date === selectedDate}
          onCreateRoutes={onCreateRoutes}
          onAddStops={onAddStops}
        />
      ))}
    </div>
  );
}
