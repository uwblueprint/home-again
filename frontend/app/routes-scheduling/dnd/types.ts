/** A day is identified by its ISO date, e.g. "2026-03-24". */
export type DayId = string;

/** Attached to every draggable stop. */
export type DragStopData = {
  type: "stop";
  stopId: string;
  /** Read out by screen readers, e.g. the donor's name. */
  label: string;
  /** The day the stop is on, or null when it's in the To Schedule panel. */
  from: DayId | null;
};

/** Attached to every droppable day. */
export type DropDayData = {
  type: "day";
  dayId: DayId;
  /** Read out by screen readers, e.g. "Tuesday, March 24". */
  label: string;
  blocked: boolean;
};

export type StopMove = {
  stopId: string;
  from: DayId | null;
  to: DayId;
};
