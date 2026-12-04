import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";

import { SchedulingDndContext } from "../dnd";

import type { StopCardStop } from "./StopCard";
import { ToScheduleSidebar } from "./ToScheduleSidebar";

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

function renderWeek() {
  render(
    <SchedulingDndContext onMoveStop={jest.fn()}>
      <ToScheduleSidebar stops={STOPS} draggable />
    </SchedulingDndContext>
  );
}

const list = () => screen.getByRole("list", { name: /^(Dropoffs|Pickups)$/ });
const cardCount = () => list().querySelectorAll("[data-slot=stop-card]").length;

describe("ToScheduleSidebar", () => {
  it("shows the total and the tab counts", () => {
    renderWeek();
    expect(screen.getByText("3 stops to schedule")).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Dropoffs (2)" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Pickups (1)" })
    ).toBeInTheDocument();
  });

  it("lists dropoffs first and switches to pickups", () => {
    renderWeek();
    expect(cardCount()).toBe(2);
    fireEvent.click(screen.getByRole("tab", { name: "Pickups (1)" }));
    expect(within(list()).getByText("Aisha Mohamed")).toBeInTheDocument();
    expect(within(list()).queryByText("Maria Lopez")).toBeNull();
  });

  it("filters as you type and keeps the tab counts in step", () => {
    renderWeek();
    fireEvent.change(screen.getByPlaceholderText("Search Request"), {
      target: { value: "maria" },
    });
    expect(cardCount()).toBe(1);
    expect(
      screen.getByRole("tab", { name: "Dropoffs (1)" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Pickups (0)" })
    ).toBeInTheDocument();
  });

  it("says when the list is empty", () => {
    renderWeek();
    fireEvent.change(screen.getByPlaceholderText("Search Request"), {
      target: { value: "zzz" },
    });
    expect(screen.getByText("No dropoffs match “zzz”.")).toBeInTheDocument();
  });

  it("makes cards draggable in the week view", () => {
    renderWeek();
    const card = within(list())
      .getByText("Maria Lopez")
      .closest("[data-slot=stop-card]");
    expect(card).toHaveAttribute("aria-roledescription", "draggable stop");
    expect(card).toHaveAttribute("tabindex", "0");
  });

  it("asks to switch views and doesn't drag in the month view", () => {
    render(<ToScheduleSidebar stops={STOPS} draggable={false} />);
    expect(
      screen.getByText("Please enter weekly schedule view to schedule stops")
    ).toBeInTheDocument();
    const card = within(list())
      .getByText("Maria Lopez")
      .closest("[data-slot=stop-card]");
    expect(card).not.toHaveAttribute("aria-roledescription");
    expect(card).not.toHaveAttribute("tabindex");
  });
});
