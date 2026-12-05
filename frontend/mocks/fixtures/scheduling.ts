import {
  addDays,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";

import type {
  BlockedDateRecord,
  CreateBlockedDateInput,
  ScheduleDaySummary,
  ScheduleStopItem,
  ScheduleStopRecord,
  ScheduleStopType,
} from "@/common/types";

/**
 * In-memory scheduling data for MSW. Dates are generated around the current
 * week so the Scheduling page always has something to show, and the
 * mutations change the store so the page behaves realistically until the
 * backend endpoints exist.
 */

const iso = (date: Date) => format(date, "yyyy-MM-dd");

const NAMES = [
  "Maria Lopez",
  "James Chen",
  "Aisha Mohamed",
  "Daniel Okafor",
  "Priya Sharma",
  "Liam O'Connor",
  "Sofia Rossi",
  "Noah Tremblay",
  "Fatima Haddad",
  "Ethan Nguyen",
  "Grace Kim",
  "Omar Siddiqui",
  "Chloe Martin",
  "Lucas Silva",
  "Hannah Park",
  "Mateo Garcia",
  "Zara Ali",
  "Benjamin Roy",
  "Amara Singh",
  "Isaac Cohen",
];

const ITEMS = [
  "Bed Frame",
  "Mattress",
  "Tables",
  "Dresser",
  "Chairs",
  "Sofa",
  "Nightstand",
  "Bookshelf",
];

/** Stops per weekday, Monday first (matches the Figma week). */
const STOPS_PER_WEEKDAY = [4, 0, 8, 4, 4, 4, 4];

type Block = BlockedDateRecord;

export type StoreResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

function itemsFor(seed: number): ScheduleStopItem[] {
  const count = 2 + (seed % 2);
  return Array.from({ length: count }, (_, index) => ({
    name: ITEMS[(seed + index * 3) % ITEMS.length],
    quantity: 1 + ((seed + index) % 3),
  }));
}

export function createSchedulingStore(today: Date = new Date()) {
  let nextId = 1;
  const newId = (prefix: string) =>
    `${prefix}-${String(nextId++).padStart(4, "0")}`;

  const thisMonday = startOfWeek(today, { weekStartsOn: 1 });

  const blocks: Block[] = [
    {
      id: newId("block"),
      start_date: iso(addDays(addWeeks(thisMonday, 1), 1)),
      end_date: iso(addDays(addWeeks(thisMonday, 1), 1)),
      reason: "Team is out of office",
    },
    {
      id: newId("block"),
      start_date: iso(addWeeks(thisMonday, 3)),
      end_date: iso(addDays(addWeeks(thisMonday, 3), 2)),
      reason: "Warehouse inventory",
    },
  ];

  const isBlocked = (date: string) =>
    blocks.some((block) => block.start_date <= date && date <= block.end_date);

  /** Another block shares at least one day with start..end. */
  const overlapsBlock = (start: string, end: string, ignoreId?: string) =>
    blocks.some(
      (block) =>
        block.id !== ignoreId &&
        block.start_date <= end &&
        start <= block.end_date
    );

  const OVERLAP = {
    ok: false,
    status: 409,
    message: "These dates overlap a day that's already blocked",
  } as const;

  const makeStop = (
    seed: number,
    type: ScheduleStopType,
    date: string | null,
    routeNumber: number | null = null
  ): ScheduleStopRecord => ({
    id: newId("stop"),
    request_id: `${type === "pickup" ? "DR" : "RF"}-${1000 + seed}`,
    donor_name: NAMES[seed % NAMES.length],
    type,
    items: itemsFor(seed),
    date,
    route_id: routeNumber ? `route-${date}-${routeNumber}` : null,
    route_number: routeNumber,
    moved_from: null,
  });

  const stops: ScheduleStopRecord[] = [];
  let seed = 0;

  // Scheduled stops from four weeks back to eight weeks ahead.
  const firstDay = addWeeks(thisMonday, -4);
  const lastDay = addDays(addWeeks(thisMonday, 8), 6);
  for (const day of eachDayOfInterval({ start: firstDay, end: lastDay })) {
    const date = iso(day);
    if (isBlocked(date)) continue;
    const weekday = (day.getDay() + 6) % 7;
    const count = STOPS_PER_WEEKDAY[weekday];
    for (let index = 0; index < count; index += 1) {
      // Two dropoffs for every pickup; the first stop of past days and of
      // this Monday is already on Route 1.
      const type: ScheduleStopType = index % 3 === 2 ? "pickup" : "dropoff";
      const onRoute = index === 0 && date <= iso(thisMonday) ? 1 : null;
      stops.push(makeStop(seed, type, date, onRoute));
      seed += 1;
    }
  }

  // The To Schedule queue: 23 dropoffs and 15 pickups, as in Figma.
  for (let index = 0; index < 23; index += 1) {
    stops.push(makeStop(seed++, "dropoff", null));
  }
  for (let index = 0; index < 15; index += 1) {
    stops.push(makeStop(seed++, "pickup", null));
  }

  /**
   * Blocking days sends any stops on them back to the To Schedule queue,
   * with their route cleared, so no stop is left hidden on a closed day.
   */
  const unscheduleStopsIn = (start: string, end: string) => {
    for (const stop of stops) {
      if (stop.date && start <= stop.date && stop.date <= end) {
        stop.date = null;
        stop.route_id = null;
        stop.route_number = null;
        stop.moved_from = null;
      }
    }
  };

  return {
    isBlocked,

    /** Stops dated within the seven days starting at `weekStart`. */
    listWeek(weekStart: string): ScheduleStopRecord[] {
      const start = weekStart;
      const end = iso(addDays(parseISO(weekStart), 6));
      return stops.filter(
        (stop) => stop.date !== null && start <= stop.date && stop.date <= end
      );
    },

    /** The To Schedule queue, optionally by type and donor / request search. */
    listUnscheduled(
      type?: ScheduleStopType,
      search?: string
    ): ScheduleStopRecord[] {
      const query = search?.trim().toLowerCase() ?? "";
      return stops.filter(
        (stop) =>
          stop.date === null &&
          (!type || stop.type === type) &&
          (!query ||
            stop.donor_name.toLowerCase().includes(query) ||
            stop.request_id.toLowerCase().includes(query))
      );
    },

    /** Per-day pickup and dropoff counts for a month ("yyyy-MM"). */
    monthSummary(month: string): ScheduleDaySummary[] {
      const first = startOfMonth(parseISO(`${month}-01`));
      return eachDayOfInterval({ start: first, end: endOfMonth(first) }).map(
        (day) => {
          const date = iso(day);
          const onDay = stops.filter((stop) => stop.date === date);
          return {
            date,
            pickups: onDay.filter((stop) => stop.type === "pickup").length,
            dropoffs: onDay.filter((stop) => stop.type === "dropoff").length,
          };
        }
      );
    },

    listBlocks(): BlockedDateRecord[] {
      return [...blocks].sort((a, b) =>
        a.start_date.localeCompare(b.start_date)
      );
    },

    /**
     * Schedule (from the queue), move (to another day; clears its route) or
     * unschedule (date null) a stop. Blocked days are refused.
     */
    setStopDate(
      stopId: string,
      date: string | null
    ): StoreResult<ScheduleStopRecord> {
      const stop = stops.find((candidate) => candidate.id === stopId);
      if (!stop) return { ok: false, status: 404, message: "Stop not found" };
      if (date && isBlocked(date)) {
        return { ok: false, status: 409, message: "That day is blocked" };
      }
      if (stop.date !== date) {
        // Moving a stop off its route to another day flags it as needing a
        // new route; unscheduling it back to the queue clears the flag.
        if (date === null) stop.moved_from = null;
        else if (stop.route_number && stop.date) stop.moved_from = stop.date;
        stop.date = date;
        stop.route_id = null;
        stop.route_number = null;
      }
      return { ok: true, data: stop };
    },

    createBlock(input: CreateBlockedDateInput): StoreResult<BlockedDateRecord> {
      if (input.end_date < input.start_date) {
        return {
          ok: false,
          status: 400,
          message: "End date can't be before start date",
        };
      }
      if (overlapsBlock(input.start_date, input.end_date)) return OVERLAP;
      const block: Block = {
        id: newId("block"),
        start_date: input.start_date,
        end_date: input.end_date,
        reason: input.reason?.trim() || null,
      };
      blocks.push(block);
      unscheduleStopsIn(block.start_date, block.end_date);
      return { ok: true, data: block };
    },

    updateBlock(
      id: string,
      input: CreateBlockedDateInput
    ): StoreResult<BlockedDateRecord> {
      const block = blocks.find((candidate) => candidate.id === id);
      if (!block) return { ok: false, status: 404, message: "Block not found" };
      if (input.end_date < input.start_date) {
        return {
          ok: false,
          status: 400,
          message: "End date can't be before start date",
        };
      }
      if (overlapsBlock(input.start_date, input.end_date, id)) return OVERLAP;
      block.start_date = input.start_date;
      block.end_date = input.end_date;
      block.reason = input.reason?.trim() || null;
      unscheduleStopsIn(block.start_date, block.end_date);
      return { ok: true, data: block };
    },

    deleteBlock(id: string): StoreResult<null> {
      const index = blocks.findIndex((candidate) => candidate.id === id);
      if (index === -1) {
        return { ok: false, status: 404, message: "Block not found" };
      }
      blocks.splice(index, 1);
      return { ok: true, data: null };
    },
  };
}

export type SchedulingStore = ReturnType<typeof createSchedulingStore>;

export const schedulingStore = createSchedulingStore();
