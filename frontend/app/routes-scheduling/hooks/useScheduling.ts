import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { eachMonthOfInterval, format, parseISO } from "date-fns";

import type { ScheduleStopType } from "@/common/types";

import {
  createBlockedDate,
  deleteBlockedDate,
  fetchBlockedDates,
  fetchMonthSummary,
  fetchUnscheduledStops,
  fetchWeekStops,
  updateBlockedDate,
  updateStopDate,
  type BlockedDateInput,
} from "../api";

/** Every scheduling query starts with this, so mutations can refresh them all. */
export const SCHEDULING_KEY = ["scheduling"] as const;

export const schedulingKeys = {
  week: (weekStart: string) => [...SCHEDULING_KEY, "week", weekStart] as const,
  month: (month: string) => [...SCHEDULING_KEY, "month", month] as const,
  unscheduled: (type?: ScheduleStopType, search?: string) =>
    [...SCHEDULING_KEY, "unscheduled", type ?? "all", search ?? ""] as const,
  blocked: () => [...SCHEDULING_KEY, "blocked"] as const,
};

const toIsoDate = (date: Date | string) =>
  typeof date === "string" ? date : format(date, "yyyy-MM-dd");
const toMonth = (month: Date | string) =>
  typeof month === "string" ? month : format(month, "yyyy-MM");

/** Stops dated in the week starting `weekStart` (a Monday). */
export function useWeekSchedule(weekStart: Date | string) {
  const start = toIsoDate(weekStart);
  return useQuery({
    queryKey: schedulingKeys.week(start),
    queryFn: () => fetchWeekStops(start),
  });
}

/** Pickup and dropoff counts per day for a month ("yyyy-MM" or a Date). */
export function useMonthSummary(month: Date | string) {
  const value = toMonth(month);
  return useQuery({
    queryKey: schedulingKeys.month(value),
    queryFn: () => fetchMonthSummary(value),
  });
}

/** The To Schedule queue, optionally filtered by type and search. */
export function useUnscheduledStops(type?: ScheduleStopType, search?: string) {
  const query = search?.trim() ?? "";
  return useQuery({
    queryKey: schedulingKeys.unscheduled(type, query),
    queryFn: () => fetchUnscheduledStops(type, query),
    placeholderData: (previous) => previous,
  });
}

/**
 * Stops scheduled from `startDate` to `endDate` (ISO, inclusive), summed from
 * the month summaries, so a range can cross months. 0 while either is empty.
 */
export function useStopCountBetween(startDate: string, endDate: string) {
  const months =
    startDate && endDate && startDate <= endDate
      ? eachMonthOfInterval({
          start: parseISO(startDate),
          end: parseISO(endDate),
        }).map(toMonth)
      : [];
  return useQueries({
    queries: months.map((month) => ({
      queryKey: schedulingKeys.month(month),
      queryFn: () => fetchMonthSummary(month),
    })),
    combine: (results) =>
      results.reduce(
        (total, result) =>
          total +
          (result.data ?? [])
            .filter((day) => startDate <= day.date && day.date <= endDate)
            .reduce((sum, day) => sum + day.pickups + day.dropoffs, 0),
        0
      ),
  });
}

export function useBlockedDates() {
  return useQuery({
    queryKey: schedulingKeys.blocked(),
    queryFn: fetchBlockedDates,
  });
}

/** Refreshes every scheduling query after a change. */
function useSchedulingMutation<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: SCHEDULING_KEY }),
  });
}

/** Puts a stop from the To Schedule queue on a day. */
export function useScheduleStop() {
  return useSchedulingMutation(
    ({ stopId, date }: { stopId: string; date: string }) =>
      updateStopDate(stopId, date)
  );
}

/** Moves a scheduled stop to another day. This clears its route. */
export function useMoveStop() {
  return useSchedulingMutation(
    ({ stopId, date }: { stopId: string; date: string }) =>
      updateStopDate(stopId, date)
  );
}

/** Sends a scheduled stop back to the To Schedule queue. */
export function useUnscheduleStop() {
  return useSchedulingMutation(({ stopId }: { stopId: string }) =>
    updateStopDate(stopId, null)
  );
}

export function useCreateBlockedDate() {
  return useSchedulingMutation((input: BlockedDateInput) =>
    createBlockedDate(input)
  );
}

export function useUpdateBlockedDate() {
  return useSchedulingMutation(
    ({ id, ...input }: BlockedDateInput & { id: string }) =>
      updateBlockedDate(id, input)
  );
}

export function useDeleteBlockedDate() {
  return useSchedulingMutation((id: string) => deleteBlockedDate(id));
}
