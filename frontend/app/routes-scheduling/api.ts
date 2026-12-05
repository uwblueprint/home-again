/**
 * Scheduling API calls. Mocked by MSW (mocks/handlers/scheduling.ts) until
 * the backend exists. Backend endpoints these need:
 *
 *   GET    /scheduling/stops?week_start=yyyy-mm-dd
 *            → ScheduleStopRecord[] dated in the 7 days from week_start
 *   GET    /scheduling/stops/unscheduled?type=pickup|dropoff&search=
 *            → ScheduleStopRecord[] with date null (search: donor or request ID)
 *   PATCH  /scheduling/stops/:id  { date: "yyyy-mm-dd" | null }
 *            → ScheduleStopRecord. Moving to another date clears route_id and
 *              route_number. 409 if the date is blocked.
 *   GET    /scheduling/summary?month=yyyy-mm
 *            → ScheduleDaySummary[] (pickup and dropoff counts per day)
 *   GET    /scheduling/blocked-dates          → BlockedDateRecord[]
 *   POST   /scheduling/blocked-dates          { start_date, end_date, reason }
 *   PUT    /scheduling/blocked-dates/:id      { start_date, end_date, reason }
 *   DELETE /scheduling/blocked-dates/:id      → 204
 *            400 when end_date is before start_date. 409 (POST, PUT) when the
 *            dates overlap another block. Stops on newly blocked dates go
 *            back to the To Schedule queue (date, route_id cleared).
 *
 * Types are in common/types/scheduling.ts.
 */

import apiClient from "@/common/lib/apiClient";
import type {
  BlockedDateRecord,
  CreateBlockedDateInput,
  ScheduleDaySummary,
  ScheduleStopItem,
  ScheduleStopRecord,
  ScheduleStopType,
} from "@/common/types";

/** A stop as the Scheduling components use it. Fits StopCard's `stop`. */
export type ScheduledStop = {
  id: string;
  donorName: string;
  requestId: string;
  type: ScheduleStopType;
  items: ScheduleStopItem[];
  /** ISO date, or null while it's in the To Schedule queue. */
  date: string | null;
  routeId: string | null;
  routeNumber: number | null;
  /** ISO date it was moved off a route from; see ScheduleStopRecord. */
  movedFrom: string | null;
};

export type BlockedDate = {
  id: string;
  startDate: string;
  endDate: string;
  reason: string | null;
};

export type BlockedDateInput = {
  startDate: string;
  endDate: string;
  reason?: string | null;
};

export type DaySummary = ScheduleDaySummary;

export const toScheduledStop = (record: ScheduleStopRecord): ScheduledStop => ({
  id: record.id,
  donorName: record.donor_name,
  requestId: record.request_id,
  type: record.type,
  items: record.items,
  date: record.date,
  routeId: record.route_id,
  routeNumber: record.route_number,
  movedFrom: record.moved_from,
});

export const toBlockedDate = (record: BlockedDateRecord): BlockedDate => ({
  id: record.id,
  startDate: record.start_date,
  endDate: record.end_date,
  reason: record.reason,
});

const toBlockedDateBody = (
  input: BlockedDateInput
): CreateBlockedDateInput => ({
  start_date: input.startDate,
  end_date: input.endDate,
  reason: input.reason ?? null,
});

export async function fetchWeekStops(
  weekStart: string
): Promise<ScheduledStop[]> {
  const response = await apiClient.get<ScheduleStopRecord[]>(
    "/scheduling/stops",
    { params: { week_start: weekStart } }
  );
  return response.data.map(toScheduledStop);
}

export async function fetchUnscheduledStops(
  type?: ScheduleStopType,
  search?: string
): Promise<ScheduledStop[]> {
  const response = await apiClient.get<ScheduleStopRecord[]>(
    "/scheduling/stops/unscheduled",
    { params: { type, search: search?.trim() || undefined } }
  );
  return response.data.map(toScheduledStop);
}

export async function fetchMonthSummary(month: string): Promise<DaySummary[]> {
  const response = await apiClient.get<ScheduleDaySummary[]>(
    "/scheduling/summary",
    { params: { month } }
  );
  return response.data;
}

export async function fetchBlockedDates(): Promise<BlockedDate[]> {
  const response = await apiClient.get<BlockedDateRecord[]>(
    "/scheduling/blocked-dates"
  );
  return response.data.map(toBlockedDate);
}

export async function updateStopDate(
  stopId: string,
  date: string | null
): Promise<ScheduledStop> {
  const response = await apiClient.patch<ScheduleStopRecord>(
    `/scheduling/stops/${stopId}`,
    { date }
  );
  return toScheduledStop(response.data);
}

export async function createBlockedDate(
  input: BlockedDateInput
): Promise<BlockedDate> {
  const response = await apiClient.post<BlockedDateRecord>(
    "/scheduling/blocked-dates",
    toBlockedDateBody(input)
  );
  return toBlockedDate(response.data);
}

export async function updateBlockedDate(
  id: string,
  input: BlockedDateInput
): Promise<BlockedDate> {
  const response = await apiClient.put<BlockedDateRecord>(
    `/scheduling/blocked-dates/${id}`,
    toBlockedDateBody(input)
  );
  return toBlockedDate(response.data);
}

export async function deleteBlockedDate(id: string): Promise<void> {
  await apiClient.delete(`/scheduling/blocked-dates/${id}`);
}

/** The API's `detail` message from a failed request, or `fallback`. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const detail = (error as { response?: { data?: { detail?: unknown } } })
    ?.response?.data?.detail;
  return typeof detail === "string" && detail ? detail : fallback;
}
