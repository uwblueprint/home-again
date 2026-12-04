import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { WeekStrip, type WeekStripDay } from "./WeekStrip";

const DAYS: WeekStripDay[] = [
  { date: "2026-03-23", count: 4 },
  { date: "2026-03-24", count: 0 },
  { date: "2026-03-25", count: 8 },
  { date: "2026-03-26", count: 4, blocked: true },
  { date: "2026-03-27", count: 4 },
  { date: "2026-03-28", count: 4 },
  { date: "2026-03-29", count: 1 },
];

describe("WeekStrip", () => {
  it("renders a pill for each day with its weekday, date and count", () => {
    render(<WeekStrip days={DAYS} onSelect={jest.fn()} />);
    const pills = screen.getAllByRole("button");
    expect(pills).toHaveLength(7);
    expect(pills[0]).toHaveTextContent("Mon23");
    expect(pills[0]).toHaveTextContent("4");
    expect(
      screen.getByRole("button", { name: "Monday, March 23, 4 stops" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sunday, March 29, 1 stop" })
    ).toBeInTheDocument();
  });

  it("marks the selected day with aria-pressed", () => {
    render(
      <WeekStrip days={DAYS} selectedDate="2026-03-25" onSelect={jest.fn()} />
    );
    expect(
      screen.getByRole("button", { name: /Wednesday, March 25/ })
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: /Monday, March 23/ })
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("selects a day when its pill is clicked", () => {
    const onSelect = jest.fn();
    render(<WeekStrip days={DAYS} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: /Tuesday, March 24/ }));
    expect(onSelect).toHaveBeenCalledWith("2026-03-24");
  });

  it("shows a ban icon instead of the count on a blocked day", () => {
    render(<WeekStrip days={DAYS} onSelect={jest.fn()} />);
    const blocked = screen.getByRole("button", {
      name: "Thursday, March 26, blocked",
    });
    expect(blocked).not.toHaveTextContent("4");
    expect(blocked.querySelector("svg")).toBeInTheDocument();
  });
});
