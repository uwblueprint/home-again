import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";

import { AddStopsPanel } from "./AddStopsPanel";
import type { StopCardStop } from "./StopCard";

const stop = (
  id: string,
  donorName: string,
  type: StopCardStop["type"]
): StopCardStop => ({
  id,
  donorName,
  requestId: `RQ-${id}`,
  type,
  items: [
    { name: "Bed Frame", quantity: 2 },
    { name: "Mattress", quantity: 2 },
  ],
});

const STOPS = [
  stop("1", "Maria Lopez", "dropoff"),
  stop("2", "James Chen", "dropoff"),
  stop("3", "Aisha Mohamed", "pickup"),
];

function renderPanel(date = "2026-03-24") {
  const handlers = { onAdd: jest.fn(), onCancel: jest.fn() };
  const view = render(
    <AddStopsPanel date={date} stops={STOPS} {...handlers} />
  );
  return { ...handlers, ...view };
}

describe("AddStopsPanel", () => {
  it("titles the panel with the day and starts on Dropoffs with counts", () => {
    renderPanel();
    expect(
      screen.getByRole("heading", {
        name: "Add stops to Tuesday March 24, 2026",
      })
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Dropoffs (2)" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(
      screen.getByRole("tab", { name: "Pickups (1)" })
    ).toBeInTheDocument();
  });

  it("shows each item on its own line (stacked rows)", () => {
    renderPanel();
    const row = screen
      .getByText("Maria Lopez")
      .closest<HTMLElement>("[data-slot=stop-card]")!;
    expect(row).toHaveAttribute("data-variant", "stacked");
    expect(within(row).getByText("(2) Bed Frame")).toBeInTheDocument();
  });

  it("keeps picks across tabs and adds them all", () => {
    const { onAdd } = renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Add Maria Lopez" }));
    fireEvent.click(screen.getByRole("tab", { name: "Pickups (1)" }));
    fireEvent.click(screen.getByRole("button", { name: "Add Aisha Mohamed" }));
    fireEvent.click(screen.getByRole("button", { name: "Add 2 stops" }));
    expect(onAdd).toHaveBeenCalledWith(["1", "3"]);
    // Picks clear after adding.
    expect(screen.getByRole("button", { name: "Add 0 stops" })).toBeDisabled();
  });

  it("updates the tab counts as you search", () => {
    renderPanel();
    fireEvent.change(screen.getByPlaceholderText("Search Request"), {
      target: { value: "james" },
    });
    expect(
      screen.getByRole("tab", { name: "Dropoffs (1)" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Pickups (0)" })
    ).toBeInTheDocument();
    expect(screen.queryByText("Maria Lopez")).not.toBeInTheDocument();
  });

  it("calls onCancel", () => {
    const { onCancel } = renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalled();
  });

  it("starts fresh when the date changes", () => {
    const { rerender, onAdd, onCancel } = renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Add Maria Lopez" }));
    expect(screen.getByRole("button", { name: "Add 1 stop" })).toBeEnabled();
    rerender(
      <AddStopsPanel
        date="2026-03-25"
        stops={STOPS}
        onAdd={onAdd}
        onCancel={onCancel}
      />
    );
    expect(screen.getByRole("button", { name: "Add 0 stops" })).toBeDisabled();
  });
});
