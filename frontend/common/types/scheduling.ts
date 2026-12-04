/**
 * Scheduling API types (snake_case, as the backend will send them). The
 * Scheduling page maps these to camelCase in app/routes-scheduling/api.ts.
 */

export type ScheduleStopType = "pickup" | "dropoff";

export interface ScheduleStopItem {
  name: string;
  quantity: number;
}

/** A pickup (from a donor) or dropoff (to a client) that goes on a route. */
export interface ScheduleStopRecord {
  id: string;
  /** The donation request or referral the stop comes from, e.g. "DR-1042". */
  request_id: string;
  donor_name: string;
  type: ScheduleStopType;
  items: ScheduleStopItem[];
  /** ISO date ("yyyy-mm-dd"); null while it's in the To Schedule queue. */
  date: string | null;
  /** Set once the stop is assigned to a route on its date. */
  route_id: string | null;
  /** "Route 1", "Route 2", … on that date. */
  route_number: number | null;
}

/** A single date (start = end) or a range the team can't run routes. */
export interface BlockedDateRecord {
  id: string;
  start_date: string;
  end_date: string;
  reason: string | null;
}

/**
 * Creating or editing a block unschedules every stop dated inside it: the
 * stop goes back to the To Schedule queue (date and route cleared).
 */
export interface CreateBlockedDateInput {
  start_date: string;
  end_date: string;
  reason?: string | null;
}

export type UpdateBlockedDateInput = CreateBlockedDateInput;

/** Per-day counts for the month overview. */
export interface ScheduleDaySummary {
  date: string;
  pickups: number;
  dropoffs: number;
}

/** Schedule, move (clears the route) or unschedule (date: null) a stop. */
export interface UpdateStopDateInput {
  date: string | null;
}
