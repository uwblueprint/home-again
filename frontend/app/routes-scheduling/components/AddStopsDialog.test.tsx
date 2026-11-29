import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";

import { AddStopsDialog } from "./AddStopsDialog";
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
  items: [{ name: "Sofa", quantity: 1 }],
});

const STOPS = [
  stop("1", "Maria Lopez", "dropoff"),
  stop("2", "James Chen", "dropoff"),
  stop("3", "Aisha Mohamed", "pickup"),
];

function renderDialog() {
  const handlers = { onOpenChange: jest.fn(), onAdd: jest.fn() };
  render(<AddStopsDialog open date="2026-03-24" stops={STOPS} {...handlers} />);
  return handlers;
}

const list = () => screen.getByRole("list");

describe("AddStopsDialog", () => {
  it("titles the dialog with the day and starts on Dropoffs", () => {
    renderDialog();
    expect(
      screen.getByRole("dialog", {
        name: "Add stops to Tuesday March 24, 2026",
      })
    ).toBeInTheDocument();
    expect(within(list()).getByText("Maria Lopez")).toBeInTheDocument();
    expect(within(list()).queryByText("Aisha Mohamed")).toBeNull();
    expect(screen.getByRole("button", { name: "Add 0 stops" })).toBeDisabled();
  });

  it("switches to Pickups", () => {
    renderDialog();
    fireEvent.click(screen.getByRole("tab", { name: "Pickups" }));
    expect(within(list()).getByText("Aisha Mohamed")).toBeInTheDocument();
    expect(within(list()).queryByText("Maria Lopez")).toBeNull();
  });

  it("toggles rows and updates the footer count", () => {
    renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Add Maria Lopez" }));
    expect(
      screen.getByRole("button", { name: "Unadd Maria Lopez" })
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Add 1 stop" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Add James Chen" }));
    expect(screen.getByRole("button", { name: "Add 2 stops" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Unadd Maria Lopez" }));
    expect(screen.getByRole("button", { name: "Add 1 stop" })).toBeEnabled();
  });

  it("keeps picks across tabs and adds them all", () => {
    const { onAdd } = renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Add Maria Lopez" }));
    fireEvent.click(screen.getByRole("tab", { name: "Pickups" }));
    fireEvent.click(screen.getByRole("button", { name: "Add Aisha Mohamed" }));
    fireEvent.click(screen.getByRole("button", { name: "Add 2 stops" }));
    expect(onAdd).toHaveBeenCalledWith(["1", "3"]);
  });

  it("filters by donor name or request ID", () => {
    renderDialog();
    const search = screen.getByPlaceholderText("Search Request");
    fireEvent.change(search, { target: { value: "james" } });
    expect(within(list()).getByText("James Chen")).toBeInTheDocument();
    expect(within(list()).queryByText("Maria Lopez")).toBeNull();

    fireEvent.change(search, { target: { value: "rq-1" } });
    expect(within(list()).getByText("Maria Lopez")).toBeInTheDocument();
  });

  it("says when nothing matches the search", () => {
    renderDialog();
    fireEvent.change(screen.getByPlaceholderText("Search Request"), {
      target: { value: "zzz" },
    });
    expect(screen.getByText("No dropoffs match “zzz”.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});
