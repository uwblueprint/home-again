import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { startOfToday } from "date-fns";

import { parseIsoDate, toIsoDate } from "@/common/utils/DateUtils";

import type { ScheduleView } from "../components";

export type ScheduleParams = {
  view: ScheduleView;
  /** Any day in the week or month being shown. Today when not in the URL. */
  date: Date;
  /** Week view: the highlighted day (ISO), e.g. picked from the month view. */
  selectedDate: string | null;
};

type ScheduleParamsUpdate = {
  view?: ScheduleView;
  date?: Date;
  selectedDate?: string | null;
};

/** A real "yyyy-mm-dd" date, or null (rejects e.g. "2026-02-31"). */
const parseDateParam = (value: string | null): Date | null => {
  const date = value ? parseIsoDate(value) : undefined;
  return date && toIsoDate(date) === value ? date : null;
};

/**
 * The Scheduling page's view, week or month and selected day, kept in the
 * URL (`?view=month&date=2026-03-23&day=2026-03-25`) so it can be linked and
 * refreshed. Bad or missing values fall back to the week view of today.
 */
export function useScheduleParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const view: ScheduleView =
    searchParams.get("view") === "month" ? "month" : "week";
  const dateParam = searchParams.get("date");
  const dayParam = searchParams.get("day");

  const selectedDate =
    view === "week" && parseDateParam(dayParam) ? dayParam : null;
  // The selected day decides the week, so a link with only `day` still
  // shows (and highlights) it.
  const date = useMemo(
    () =>
      parseDateParam(selectedDate) ??
      parseDateParam(dateParam) ??
      startOfToday(),
    [selectedDate, dateParam]
  );

  /**
   * Picking a day also shows its week. Changing the week or month on its own
   * clears the selected day.
   */
  const update = useCallback(
    (next: ScheduleParamsUpdate) => {
      const params = new URLSearchParams(searchParams.toString());
      const nextView = next.view ?? view;
      const nextDay =
        next.selectedDate !== undefined
          ? next.selectedDate
          : next.date
            ? null
            : selectedDate;
      const nextDate = (nextDay && parseIsoDate(nextDay)) || next.date || date;

      if (nextView === "month") params.set("view", "month");
      else params.delete("view");
      params.set("date", toIsoDate(nextDate));
      if (nextDay && nextView === "week") params.set("day", nextDay);
      else params.delete("day");

      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [date, pathname, router, searchParams, selectedDate, view]
  );

  return { view, date, selectedDate, update };
}
