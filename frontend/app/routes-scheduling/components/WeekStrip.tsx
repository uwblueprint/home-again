"use client";

import { format, parseISO } from "date-fns";

import { CountBadge } from "@/common/components/ui";
import { cn } from "@/common/lib/utils";

export type WeekStripDay = {
  /** ISO date, e.g. "2026-03-23". */
  date: string;
  /** Stops scheduled that day. */
  count: number;
  blocked?: boolean;
};

type DayPillProps = WeekStripDay & {
  selected?: boolean;
  onSelect?: (date: string) => void;
};

/** One day above the week board: weekday, date and stop count. */
export function DayPill({
  date,
  count,
  blocked = false,
  selected = false,
  onSelect,
}: DayPillProps) {
  const day = parseISO(date);
  const status = blocked
    ? "blocked"
    : `${count} ${count === 1 ? "stop" : "stops"}`;

  return (
    <button
      type="button"
      data-slot="day-pill"
      aria-pressed={selected}
      aria-label={`${format(day, "EEEE, MMMM d")}, ${status}`}
      onClick={() => onSelect?.(date)}
      className={cn(
        "flex w-full min-w-0 cursor-pointer items-start justify-between gap-xs rounded-xl border border-(--unofficial-border-3) bg-background p-sm text-left outline-none transition-colors hover:bg-(--unofficial-secondary-hover) focus-visible:ring-3 focus-visible:ring-ring/50",
        blocked &&
          "bg-(--unofficial-destructive-subtle) hover:bg-(--unofficial-destructive-subtle)",
        // A ring on top of the border reads as a 2px border without
        // shifting the layout.
        selected && "border-primary ring-1 ring-primary"
      )}
    >
      <span className="flex flex-col gap-2xs">
        <span className="text-paragraph-mini text-muted-foreground">
          {format(day, "EEE")}
        </span>
        <span className="text-paragraph-small font-semibold text-foreground">
          {format(day, "d")}
        </span>
      </span>
      <CountBadge
        count={count}
        selected={selected}
        blocked={blocked}
        aria-hidden
      />
    </button>
  );
}

type WeekStripProps = {
  /** The seven days of the week, Monday first. */
  days: WeekStripDay[];
  selectedDate?: string | null;
  /** Select a day; the page scrolls its column into view. */
  onSelect: (date: string) => void;
  className?: string;
};

/**
 * The row of seven day pills above the week board. Clicking a pill selects
 * that day.
 */
export function WeekStrip({
  days,
  selectedDate,
  onSelect,
  className,
}: WeekStripProps) {
  return (
    <div
      role="group"
      aria-label="Days of the week"
      className={cn("grid grid-cols-7 gap-sm", className)}
    >
      {days.map((day) => (
        <DayPill
          key={day.date}
          {...day}
          selected={day.date === selectedDate}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
