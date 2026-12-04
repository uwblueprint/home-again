"use client";

import type { ReactNode, Ref } from "react";
import { format, parseISO } from "date-fns";
import { BanIcon, MapPinPenIcon } from "lucide-react";

import { Button, DropZone } from "@/common/components/ui";
import { cn } from "@/common/lib/utils";

import { StopCard, type StopCardStop } from "./StopCard";

type DayColumnProps<TStop extends StopCardStop> = {
  /** ISO date, e.g. "2026-03-23". */
  date: string;
  stops: TStop[];
  /** Plum border, when its day pill is selected. */
  selected?: boolean;
  /** Red, "Operations closed for the day", no drops or stops. */
  blocked?: boolean;
  /** Highlights the column while a stop is dragged over it. */
  isOver?: boolean;
  /** Register the column as a droppable (see useDroppableDay). */
  ref?: Ref<HTMLElement>;
  /**
   * Goes to the Route creation page. That page isn't designed yet, so the
   * button is a stub until it is. Disabled when the day has no stops.
   */
  onCreateRoutes?: (date: string) => void;
  /**
   * Shows "Add a stop" boxes that open the Add Stops dialog (the flow
   * without the To Schedule panel). Without it, an empty day shows
   * "Drag and drop to schedule".
   */
  onAddStops?: (date: string) => void;
  /** How each stop renders, e.g. wrapped to make it draggable. */
  renderStop?: (stop: TStop) => ReactNode;
  className?: string;
};

const stopsLabel = (count: number) =>
  `${count} ${count === 1 ? "stop" : "stops"} scheduled`;

/**
 * One day of the week board: the date, "N stops scheduled", a "Create
 * routes" button and that day's stops. The list scrolls on its own when it
 * has more stops than fit.
 */
export function DayColumn<TStop extends StopCardStop>({
  date,
  stops,
  selected = false,
  blocked = false,
  isOver = false,
  ref,
  onCreateRoutes,
  onAddStops,
  renderStop = (stop) => <StopCard stop={stop} />,
  className,
}: DayColumnProps<TStop>) {
  const day = parseISO(date);
  const title = format(day, "EEE, MMM d");
  const isEmpty = stops.length === 0;

  return (
    <section
      ref={ref}
      data-slot="day-column"
      data-day={date}
      data-selected={selected || undefined}
      data-blocked={blocked || undefined}
      aria-label={format(day, "EEEE, MMMM d")}
      className={cn(
        "flex min-h-0 w-66 shrink-0 flex-col rounded-xl",
        selected && "ring-1 ring-primary",
        className
      )}
    >
      <header
        className={cn(
          "flex items-start gap-sm rounded-t-xl border border-(--unofficial-border-3) bg-background p-sm",
          selected && "border-primary"
        )}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-sm">
          <h2 className="whitespace-nowrap text-paragraph-small font-semibold text-foreground">
            {title}
          </h2>
          {blocked ? (
            <p className="flex items-center gap-2xs text-paragraph-mini text-muted-foreground">
              <BanIcon aria-hidden className="size-4" />
              Blocked
            </p>
          ) : (
            <p className="whitespace-nowrap text-paragraph-mini text-muted-foreground">
              {stopsLabel(stops.length)}
            </p>
          )}
        </div>
        {blocked ? null : (
          <Button
            variant="secondary"
            className="min-h-8 gap-1.5 px-3 py-1.5"
            disabled={isEmpty}
            onClick={() => onCreateRoutes?.(date)}
          >
            <MapPinPenIcon aria-hidden />
            Create routes
          </Button>
        )}
      </header>

      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-sm overflow-y-auto rounded-b-xl border border-t-0 border-(--unofficial-border-3) bg-(--unofficial-accent-0) px-sm py-xl transition-colors",
          selected && "border-primary",
          blocked && "bg-(--unofficial-destructive-subtle)",
          isOver && !blocked && "bg-primary/5"
        )}
      >
        {blocked ? (
          <p className="text-center text-paragraph-mini text-muted-foreground">
            Operations closed for the day
          </p>
        ) : isEmpty ? (
          onAddStops ? (
            <DropZone isActive={isOver} onClick={() => onAddStops(date)}>
              Add a stop
            </DropZone>
          ) : (
            <DropZone isActive={isOver}>Drag and drop to schedule</DropZone>
          )
        ) : (
          <>
            <ul
              aria-label={`Stops on ${title}`}
              className="flex flex-col gap-sm"
            >
              {stops.map((stop) => (
                <li key={stop.id}>{renderStop(stop)}</li>
              ))}
            </ul>
            {onAddStops ? (
              <DropZone onClick={() => onAddStops(date)}>Add a stop</DropZone>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
