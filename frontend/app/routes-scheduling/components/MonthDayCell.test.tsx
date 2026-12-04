import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { MonthDayCell } from "./MonthDayCell";

describe("MonthDayCell", () => {
  it("shows the date, total count and dropoff / pickup tags", () => {
    render(<MonthDayCell date="2026-03-01" dropoffs={2} pickups={1} />);
    const cell = screen.getByRole("button", {
      name: "Sunday, March 1, 3 stops",
    });
    expect(cell).toHaveTextContent("1");
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("2 Dropoffs")).toBeInTheDocument();
    expect(screen.getByText("1 Pickup")).toBeInTheDocument();
  });

  it("leaves out tags for zero counts", () => {
    render(<MonthDayCell date="2026-03-01" dropoffs={0} pickups={1} />);
    expect(screen.queryByText(/Dropoff/)).not.toBeInTheDocument();
    expect(screen.getByText("1 Pickup")).toBeInTheDocument();
  });

  it("calls onClick with the date", () => {
    const onClick = jest.fn();
    render(
      <MonthDayCell
        date="2026-03-11"
        dropoffs={2}
        pickups={1}
        onClick={onClick}
      />
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledWith("2026-03-11");
  });

  it("shows the reason and no tags on a blocked day", () => {
    const onClick = jest.fn();
    render(
      <MonthDayCell
        date="2026-03-02"
        dropoffs={2}
        pickups={1}
        blocked
        blockReason="Team is out of office"
        onClick={onClick}
      />
    );
    const cell = screen.getByRole("button", {
      name: "Monday, March 2, blocked: Team is out of office",
    });
    expect(screen.getByText("Team is out of office")).toBeInTheDocument();
    expect(screen.queryByText(/Dropoff/)).not.toBeInTheDocument();
    fireEvent.click(cell);
    expect(onClick).toHaveBeenCalledWith("2026-03-02");
  });

  it("greys out days outside the month with no content and no button", () => {
    render(
      <MonthDayCell date="2026-04-01" dropoffs={2} pickups={1} outsideMonth />
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.queryByText(/Dropoff/)).not.toBeInTheDocument();
  });
});
