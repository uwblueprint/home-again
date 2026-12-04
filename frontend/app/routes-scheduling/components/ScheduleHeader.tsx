"use client";

import {
  addMonths,
  addWeeks,
  endOfWeek,
  format,
  isSameWeek,
  startOfWeek,
} from "date-fns";
import { BanIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button, Tabs, TabsList, TabsTrigger } from "@/common/components/ui";

export type ScheduleView = "week" | "month";

const WEEK = { weekStartsOn: 1 } as const;

const SUBTITLE: Record<ScheduleView, string> = {
  week: "Drag and organize stops across the week",
  month: "View availability and plan ahead for the month",
};

/** "This Week" / "Week of March 8" / "March 2026". */
export function scheduleTitle(
  view: ScheduleView,
  date: Date,
  today: Date = new Date()
): string {
  if (view === "month") return format(date, "MMMM yyyy");
  if (isSameWeek(date, today, WEEK)) return "This Week";
  return `Week of ${format(startOfWeek(date, WEEK), "MMMM d")}`;
}

/** "Mon, Mar 23 - Sun, Mar 29". */
export function weekRangeLabel(date: Date): string {
  return `${format(startOfWeek(date, WEEK), "EEE, MMM d")} - ${format(
    endOfWeek(date, WEEK),
    "EEE, MMM d"
  )}`;
}

type ScheduleHeaderProps = {
  view: ScheduleView;
  onViewChange: (view: ScheduleView) => void;
  /** Any day in the week or month being shown. */
  date: Date;
  /** Called with the date one week or month earlier or later. */
  onDateChange: (date: Date) => void;
  /** Month view only: opens the Block Availability dialog. */
  onBlockAvailability?: () => void;
  /** Override "today", for tests. */
  today?: Date;
};

/**
 * The top of the Scheduling page: previous and next arrows, the title and
 * week range, the Weekly Schedule / Month Overview tabs, and the subtitle
 * (plus "Block Availability" in the month view).
 */
export function ScheduleHeader({
  view,
  onViewChange,
  date,
  onDateChange,
  onBlockAvailability,
  today,
}: ScheduleHeaderProps) {
  const step = (amount: number) =>
    onDateChange(
      view === "week" ? addWeeks(date, amount) : addMonths(date, amount)
    );
  const unit = view === "week" ? "week" : "month";

  return (
    <header className="flex flex-col gap-md">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex items-center gap-sm">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Previous ${unit}`}
            onClick={() => step(-1)}
          >
            <ChevronLeftIcon className="size-6" />
          </Button>
          <h1 className="flex flex-wrap items-baseline gap-x-sm text-heading-4 font-semibold text-foreground">
            {scheduleTitle(view, date, today)}
            {view === "week" ? (
              <span className="text-paragraph-regular font-normal">
                {weekRangeLabel(date)}
              </span>
            ) : null}
          </h1>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Next ${unit}`}
            onClick={() => step(1)}
          >
            <ChevronRightIcon className="size-6" />
          </Button>
        </div>

        <Tabs
          value={view}
          onValueChange={(value) => onViewChange(value as ScheduleView)}
        >
          <TabsList variant="segmented" aria-label="Schedule view">
            <TabsTrigger value="week" className="px-sm">
              Weekly Schedule
            </TabsTrigger>
            <TabsTrigger value="month" className="px-sm">
              Month Overview
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex min-h-10 items-center justify-between gap-md">
        <p className="text-paragraph-small font-medium text-foreground">
          {SUBTITLE[view]}
        </p>
        {view === "month" ? (
          <Button
            variant="ghost"
            size="xl"
            className="px-xl text-paragraph-small text-(--unofficial-ghost-foreground)"
            onClick={onBlockAvailability}
          >
            <BanIcon aria-hidden />
            Block Availability
          </Button>
        ) : null}
      </div>
    </header>
  );
}
