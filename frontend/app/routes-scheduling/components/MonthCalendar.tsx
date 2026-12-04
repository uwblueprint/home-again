"use client";

import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";

import { cn } from "@/common/lib/utils";

import { MonthDayCell } from "./MonthDayCell";

const WEEK = { weekStartsOn: 1 } as const;

/** As labelled in Figma. */
const WEEKDAYS = [
  { short: "MON", long: "Monday" },
  { short: "TUE", long: "Tuesday" },
  { short: "WED", long: "Wednesday" },
  { short: "THUR", long: "Thursday" },
  { short: "FRI", long: "Friday" },
  { short: "SAT", long: "Saturday" },
  { short: "SUN", long: "Sunday" },
];

export type MonthCalendarBlock = {
  id: string;
  /** ISO dates, inclusive. A single date has start = end. */
  startDate: string;
  endDate: string;
  reason: string | null;
};

export type MonthCalendarSummary = {
  date: string;
  pickups: number;
  dropoffs: number;
};

/**
 * Every day shown for a month, Monday first: the leading days of the
 * previous month, the month itself and the trailing days of the next month.
 * Always whole weeks, so 5 or 6 rows.
 */
export function monthGridDays(month: Date): Date[] {
  return eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), WEEK),
    end: endOfWeek(endOfMonth(month), WEEK),
  });
}

/** The block covering an ISO date, if any. */
export function blockFor(
  date: string,
  blocks: MonthCalendarBlock[]
): MonthCalendarBlock | undefined {
  return blocks.find(
    (block) => block.startDate <= date && date <= block.endDate
  );
}

type MonthCalendarProps = {
  /** Any day in the month to show. */
  month: Date;
  /** Per-day counts; days without an entry show zero. */
  summaries: MonthCalendarSummary[];
  blocks: MonthCalendarBlock[];
  /** A normal day was clicked: open that week with the day selected. */
  onSelectDay?: (date: string) => void;
  /** A blocked day was clicked: open the edit Block Availability dialog. */
  onSelectBlock?: (block: MonthCalendarBlock) => void;
  className?: string;
};

/**
 * The month overview: MON to SUN headers over a 7-column grid of Month Day
 * Cells, including the leading and trailing days of the next and previous
 * months.
 */
export function MonthCalendar({
  month,
  summaries,
  blocks,
  onSelectDay,
  onSelectBlock,
  className,
}: MonthCalendarProps) {
  const counts = new Map(summaries.map((day) => [day.date, day]));

  return (
    <div
      role="table"
      aria-label={format(month, "MMMM yyyy")}
      className={cn(
        "grid grid-cols-7 overflow-hidden rounded-lg border-t border-l border-border",
        className
      )}
    >
      <div role="row" className="contents">
        {WEEKDAYS.map((weekday) => (
          <div
            key={weekday.short}
            role="columnheader"
            aria-label={weekday.long}
            className="border-r border-b border-border bg-background p-sm text-paragraph-regular font-medium text-muted-foreground"
          >
            {weekday.short}
          </div>
        ))}
      </div>

      {chunkWeeks(monthGridDays(month)).map((week) => (
        <div
          key={format(week[0], "yyyy-MM-dd")}
          role="row"
          className="contents"
        >
          {week.map((day) => {
            const date = format(day, "yyyy-MM-dd");
            const outsideMonth = !isSameMonth(day, month);
            const block = outsideMonth ? undefined : blockFor(date, blocks);
            const count = counts.get(date);
            return (
              <div key={date} role="cell" className="min-w-0">
                <MonthDayCell
                  date={date}
                  pickups={count?.pickups ?? 0}
                  dropoffs={count?.dropoffs ?? 0}
                  blocked={Boolean(block)}
                  blockReason={block?.reason}
                  outsideMonth={outsideMonth}
                  onClick={() =>
                    block ? onSelectBlock?.(block) : onSelectDay?.(date)
                  }
                  className="border-0 border-r border-b"
                />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function chunkWeeks(days: Date[]): Date[][] {
  const weeks: Date[][] = [];
  for (let index = 0; index < days.length; index += 7) {
    weeks.push(days.slice(index, index + 7));
  }
  return weeks;
}
