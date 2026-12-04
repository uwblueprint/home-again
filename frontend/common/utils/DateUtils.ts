/** Matches a date-only ISO string, e.g. "2026-03-14". */
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parse an ISO string for display.
 *
 * Date-only strings ("2026-03-14") are parsed as UTC midnight per the ECMAScript
 * spec, so formatting them in local time renders the *previous* day anywhere west
 * of UTC — including all of Newfoundland. Those are built in local time instead.
 * Strings carrying a time are left to the platform parser, which handles offsets.
 */
function parseForDisplay(dateString: string): Date {
  const dateOnly = DATE_ONLY.exec(dateString);
  if (!dateOnly) return new Date(dateString);

  const [, year, month, day] = dateOnly;
  return new Date(Number(year), Number(month) - 1, Number(day));
}

/**
 * Formats ISO date strings to a readable format.
 */
export function formatDate(dateString: string): string {
  if (!dateString) return "—";

  const date = parseForDisplay(dateString);
  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Formats an ISO date string with the full month name, e.g. "March 26, 2026".
 */
export function formatLongDate(dateString: string): string {
  if (!dateString) return "—";

  const date = parseForDisplay(dateString);
  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Formats an ISO date string day-first with the full month name, e.g.
 * "26 March 2026".
 */
export function formatDayMonthYear(dateString: string): string {
  if (!dateString) return "—";

  const date = parseForDisplay(dateString);
  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Formats an ISO date string to a compact "Mar 26" label.
 */
export function formatShortDate(dateString: string): string {
  if (!dateString) return "—";

  const date = parseForDisplay(dateString);
  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/**
 * "yyyy-mm-dd" → a Date at local midnight, so the picked day never shifts by
 * time zone. Returns undefined for anything else (including "").
 */
export function parseIsoDate(iso: string): Date | undefined {
  const match = DATE_ONLY.exec(iso);
  return match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : undefined;
}

/** A Date → "yyyy-mm-dd" in local time (the inverse of parseIsoDate). */
export function toIsoDate(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
