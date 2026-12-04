import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { format } from "date-fns";

import {
  MonthCalendar,
  monthGridDays,
  type MonthCalendarBlock,
} from "./MonthCalendar";

const iso = (date: Date) => format(date, "yyyy-MM-dd");

describe("monthGridDays", () => {
  it.each([
    // [month, first shown day, last shown day, weeks]
    [
      "March 2026 (starts Sunday)",
      new Date(2026, 2, 1),
      "2026-02-23",
      "2026-04-05",
      6,
    ],
    [
      "February 2027 (starts Monday)",
      new Date(2027, 1, 1),
      "2027-02-01",
      "2027-02-28",
      4,
    ],
    [
      "April 2026 (starts Wednesday)",
      new Date(2026, 3, 1),
      "2026-03-30",
      "2026-05-03",
      5,
    ],
    [
      "August 2026 (starts Saturday, 6 weeks)",
      new Date(2026, 7, 1),
      "2026-07-27",
      "2026-09-06",
      6,
    ],
  ])("covers whole weeks for %s", (_, month, first, last, weeks) => {
    const days = monthGridDays(month);
    expect(iso(days[0])).toBe(first);
    expect(iso(days[days.length - 1])).toBe(last);
    expect(days).toHaveLength(weeks * 7);
    expect(days[0].getDay()).toBe(1);
  });
});

const BLOCKS: MonthCalendarBlock[] = [
  {
    id: "block-1",
    startDate: "2026-03-02",
    endDate: "2026-03-04",
    reason: "Team is out of office",
  },
];

function renderMarch() {
  const handlers = { onSelectDay: jest.fn(), onSelectBlock: jest.fn() };
  render(
    <MonthCalendar
      month={new Date(2026, 2, 15)}
      summaries={[{ date: "2026-03-11", pickups: 1, dropoffs: 2 }]}
      blocks={BLOCKS}
      {...handlers}
    />
  );
  return handlers;
}

describe("MonthCalendar", () => {
  it("has MON to SUN headers", () => {
    renderMarch();
    const headers = screen.getAllByRole("columnheader");
    expect(headers.map((header) => header.textContent)).toEqual([
      "MON",
      "TUE",
      "WED",
      "THUR",
      "FRI",
      "SAT",
      "SUN",
    ]);
  });

  it("shows counts on the right days and zero elsewhere", () => {
    renderMarch();
    expect(
      screen.getByRole("button", { name: "Wednesday, March 11, 3 stops" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Thursday, March 12, 0 stops" })
    ).toBeInTheDocument();
  });

  it("marks every day of a blocked range, and only those", () => {
    renderMarch();
    for (const name of [
      "Monday, March 2, blocked: Team is out of office",
      "Tuesday, March 3, blocked: Team is out of office",
      "Wednesday, March 4, blocked: Team is out of office",
    ]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    expect(
      screen.getByRole("button", { name: "Thursday, March 5, 0 stops" })
    ).toBeInTheDocument();
  });

  it("greys out leading and trailing days without buttons", () => {
    renderMarch();
    // March 2026: Feb 23–28 lead, Apr 1–5 trail → 31 clickable days.
    expect(screen.getAllByRole("button")).toHaveLength(31);
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(7); // header + 6 weeks
    expect(within(rows[1]).getAllByRole("cell")[0]).toHaveTextContent("23");
  });

  it("opens a day, or the block when the day is blocked", () => {
    const { onSelectDay, onSelectBlock } = renderMarch();
    fireEvent.click(screen.getByRole("button", { name: /March 11/ }));
    expect(onSelectDay).toHaveBeenCalledWith("2026-03-11");

    fireEvent.click(screen.getByRole("button", { name: /March 3,/ }));
    expect(onSelectBlock).toHaveBeenCalledWith(BLOCKS[0]);
    expect(onSelectDay).toHaveBeenCalledTimes(1);
  });
});
