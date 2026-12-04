import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import {
  ScheduleHeader,
  scheduleTitle,
  weekRangeLabel,
} from "./ScheduleHeader";

// Wednesday, March 25 2026.
const TODAY = new Date(2026, 2, 25);

function renderHeader(
  props: Partial<React.ComponentProps<typeof ScheduleHeader>> = {}
) {
  const handlers = {
    onViewChange: jest.fn(),
    onDateChange: jest.fn(),
    onBlockAvailability: jest.fn(),
  };
  render(
    <ScheduleHeader
      view="week"
      date={TODAY}
      today={TODAY}
      {...handlers}
      {...props}
    />
  );
  return handlers;
}

describe("scheduleTitle", () => {
  it('says "This Week" for the current week', () => {
    expect(scheduleTitle("week", new Date(2026, 2, 23), TODAY)).toBe(
      "This Week"
    );
    expect(scheduleTitle("week", new Date(2026, 2, 29), TODAY)).toBe(
      "This Week"
    );
  });

  it('says "Week of …" for other weeks, using the Monday', () => {
    expect(scheduleTitle("week", new Date(2026, 2, 11), TODAY)).toBe(
      "Week of March 9"
    );
  });

  it("shows the month and year in the month view", () => {
    expect(scheduleTitle("month", TODAY, TODAY)).toBe("March 2026");
  });
});

describe("weekRangeLabel", () => {
  it("spans Monday to Sunday", () => {
    expect(weekRangeLabel(TODAY)).toBe("Mon, Mar 23 - Sun, Mar 29");
  });
});

describe("ScheduleHeader", () => {
  it("shows the week title, range and subtitle", () => {
    renderHeader();
    expect(
      screen.getByRole("heading", { name: /This Week/ })
    ).toHaveTextContent("This WeekMon, Mar 23 - Sun, Mar 29");
    expect(
      screen.getByText("Drag and organize stops across the week")
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Block Availability/ })
    ).not.toBeInTheDocument();
  });

  it("moves by a week in the week view", () => {
    const { onDateChange } = renderHeader();
    fireEvent.click(screen.getByRole("button", { name: "Next week" }));
    expect(onDateChange).toHaveBeenCalledWith(new Date(2026, 3, 1));
    fireEvent.click(screen.getByRole("button", { name: "Previous week" }));
    expect(onDateChange).toHaveBeenLastCalledWith(new Date(2026, 2, 18));
  });

  it("moves by a month in the month view", () => {
    const { onDateChange } = renderHeader({ view: "month" });
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(onDateChange).toHaveBeenCalledWith(new Date(2026, 3, 25));
  });

  it("shows the month subtitle and Block Availability in the month view", () => {
    const { onBlockAvailability } = renderHeader({ view: "month" });
    expect(screen.getByRole("heading")).toHaveTextContent("March 2026");
    expect(
      screen.getByText("View availability and plan ahead for the month")
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Block Availability" }));
    expect(onBlockAvailability).toHaveBeenCalled();
  });

  it("switches views from the tabs", () => {
    const { onViewChange } = renderHeader();
    fireEvent.click(screen.getByRole("tab", { name: "Month Overview" }));
    expect(onViewChange).toHaveBeenCalledWith("month");
  });
});
