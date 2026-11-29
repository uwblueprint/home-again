import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";

import { DayColumn } from "./DayColumn";
import type { StopCardStop } from "./StopCard";

const stops: StopCardStop[] = [
  {
    id: "s1",
    donorName: "Maria Lopez",
    requestId: "RF-1001",
    type: "dropoff",
    items: [{ name: "Sofa", quantity: 1 }],
  },
  {
    id: "s2",
    donorName: "James Chen",
    requestId: "DR-1002",
    type: "pickup",
    items: [{ name: "Table", quantity: 2 }],
  },
];

const column = () => screen.getByRole("region", { name: "Monday, March 23" });

describe("DayColumn", () => {
  it("shows the date, stop count and stops", () => {
    render(<DayColumn date="2026-03-23" stops={stops} />);
    expect(
      within(column()).getByRole("heading", { name: "Mon, Mar 23" })
    ).toBeInTheDocument();
    expect(screen.getByText("2 stops scheduled")).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Stops on Mon, Mar 23" });
    expect(within(list).getByText("Maria Lopez")).toBeInTheDocument();
    expect(within(list).getByText("James Chen")).toBeInTheDocument();
  });

  it("calls Create routes with the date", () => {
    const onCreateRoutes = jest.fn();
    render(
      <DayColumn
        date="2026-03-23"
        stops={stops}
        onCreateRoutes={onCreateRoutes}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Create routes" }));
    expect(onCreateRoutes).toHaveBeenCalledWith("2026-03-23");
  });

  it("shows a drop zone and disables Create routes when empty", () => {
    render(<DayColumn date="2026-03-23" stops={[]} />);
    expect(screen.getByText("0 stops scheduled")).toBeInTheDocument();
    expect(screen.getByText("Drag and drop to schedule")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create routes" })
    ).toBeDisabled();
  });

  it("offers Add a stop in the add-stops flow", () => {
    const onAddStops = jest.fn();
    const { rerender } = render(
      <DayColumn date="2026-03-23" stops={[]} onAddStops={onAddStops} />
    );
    fireEvent.click(screen.getByRole("button", { name: "Add a stop" }));
    expect(onAddStops).toHaveBeenCalledWith("2026-03-23");

    rerender(
      <DayColumn date="2026-03-23" stops={stops} onAddStops={onAddStops} />
    );
    expect(
      screen.getByRole("button", { name: "Add a stop" })
    ).toBeInTheDocument();
  });

  it("shows Blocked and no stops, drop zone or Create routes when blocked", () => {
    render(<DayColumn date="2026-03-23" stops={stops} blocked />);
    expect(within(column()).getByText("Blocked")).toBeInTheDocument();
    expect(
      screen.getByText("Operations closed for the day")
    ).toBeInTheDocument();
    expect(screen.queryByText("Maria Lopez")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("marks itself selected", () => {
    render(<DayColumn date="2026-03-23" stops={stops} selected />);
    expect(column()).toHaveAttribute("data-selected", "true");
  });

  it("highlights the drop zone while a stop is over an empty day", () => {
    render(<DayColumn date="2026-03-23" stops={[]} isOver />);
    expect(screen.getByText("Drag and drop to schedule")).toHaveAttribute(
      "data-active",
      "true"
    );
  });

  it("renders stops through renderStop", () => {
    render(
      <DayColumn
        date="2026-03-23"
        stops={stops}
        renderStop={(stop) => <span>custom {stop.donorName}</span>}
      />
    );
    expect(screen.getByText("custom Maria Lopez")).toBeInTheDocument();
  });
});
