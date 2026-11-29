"use client";

import { format, parseISO } from "date-fns";

import { Badge, CountBadge } from "@/common/components/ui";
import { cn } from "@/common/lib/utils";

export type MonthDay = {
  /** ISO date, e.g. "2026-03-01". */
  date: string;
  pickups: number;
  dropoffs: number;
  blocked?: boolean;
  /** Shown on a blocked day, e.g. "Team is out of office". */
  blockReason?: string | null;
};

type MonthDayCellProps = MonthDay & {
  /** Leading / trailing days from the previous or next month. */
  outsideMonth?: boolean;
  /**
   * Called with the date. The page opens that week with the day selected,
   * or the edit Block Availability dialog for a blocked day.
   */
  onClick?: (date: string) => void;
  className?: string;
};

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

/**
 * One day in the month grid: the date, a stop count and "2 Dropoffs" /
 * "1 Pickup" tags. Blocked days are tinted red with the reason; days outside
 * the month are greyed out with no content.
 */
export function MonthDayCell({
  date,
  pickups,
  dropoffs,
  blocked = false,
  blockReason,
  outsideMonth = false,
  onClick,
  className,
}: MonthDayCellProps) {
  const day = parseISO(date);
  const dayNumber = (
    <span
      className={cn(
        "text-paragraph-large font-medium text-foreground",
        (blocked || outsideMonth) && "opacity-40"
      )}
    >
      {format(day, "d")}
    </span>
  );
  const cellClasses = cn(
    "flex h-full min-h-36 w-full min-w-0 flex-col justify-between border border-border bg-background p-sm text-left",
    className
  );

  if (outsideMonth) {
    return (
      <div
        data-slot="month-day-cell"
        data-outside-month
        className={cn(cellClasses, "justify-start bg-(--unofficial-accent-0)")}
      >
        {dayNumber}
      </div>
    );
  }

  const total = pickups + dropoffs;
  const label = `${format(day, "EEEE, MMMM d")}, ${
    blocked
      ? `blocked${blockReason ? `: ${blockReason}` : ""}`
      : plural(total, "stop")
  }`;

  return (
    <button
      type="button"
      data-slot="month-day-cell"
      data-blocked={blocked || undefined}
      aria-label={label}
      onClick={() => onClick?.(date)}
      className={cn(
        cellClasses,
        "cursor-pointer outline-none transition-colors hover:bg-(--unofficial-secondary-hover) focus-visible:relative focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50",
        blocked &&
          "bg-(--unofficial-destructive-subtle) hover:bg-(--unofficial-destructive-subtle)"
      )}
    >
      <span className="flex w-full items-start justify-between gap-xs">
        {dayNumber}
        <CountBadge count={total} blocked={blocked} aria-hidden />
      </span>

      {blocked ? (
        blockReason ? (
          <span className="line-clamp-2 w-full text-center text-paragraph-mini font-semibold text-secondary-foreground">
            {blockReason}
          </span>
        ) : null
      ) : (
        <span className="flex flex-col items-start gap-2.5">
          {dropoffs > 0 ? (
            <Badge variant="secondary" className="font-semibold">
              {plural(dropoffs, "Dropoff")}
            </Badge>
          ) : null}
          {pickups > 0 ? (
            <Badge variant="secondary" className="font-semibold">
              {plural(pickups, "Pickup")}
            </Badge>
          ) : null}
        </span>
      )}
    </button>
  );
}
