import { act, fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";

import { ToScheduleSidebar } from "./ToScheduleSidebar";
import {
  movedNote,
  ScheduleDndProvider,
  WeekBoard,
  type BoardStop,
  type WeekBoardDay,
} from "./WeekBoard";

// jsdom has no layout. Columns sit side by side by date, cards sit inside
// their column, and the To Schedule panel is off to the right.
const COLUMN_LEFT: Record<string, number> = {
  "2026-03-23": 0,
  "2026-03-24": 300,
  "2026-03-25": 600,
};
const rectFor = (element: Element): [number, number, number, number] => {
  const el = element as HTMLElement;
  if (el.dataset?.day)
    return [COLUMN_LEFT[el.dataset.day] ?? 2000, 0, 264, 600];
  if (el.dataset?.slot === "stop-card") {
    const column = el.closest<HTMLElement>("[data-day]");
    if (column)
      return [(COLUMN_LEFT[column.dataset.day!] ?? 2000) + 10, 50, 240, 100];
    return [1000, 50, 240, 100]; // in the To Schedule panel
  }
  return [0, 0, 0, 0];
};
const originalGetRect = Element.prototype.getBoundingClientRect;
beforeAll(() => {
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const [left, top, width, height] = rectFor(this);
    return {
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
      toJSON: () => ({}),
    } as DOMRect;
  };
});
afterAll(() => {
  Element.prototype.getBoundingClientRect = originalGetRect;
});

const stop = (
  id: string,
  donorName: string,
  date: string | null,
  routeNumber: number | null = null
): BoardStop => ({
  id,
  donorName,
  requestId: `RQ-${id}`,
  type: "dropoff",
  items: [{ name: "Sofa", quantity: 1 }],
  date,
  routeNumber,
});

const onRoute = stop("s1", "Maria Lopez", "2026-03-23", 1);
const offRoute = stop("s2", "James Chen", "2026-03-23");
const queued = stop("q1", "Aisha Mohamed", null);

const DAYS: WeekBoardDay[] = [
  { date: "2026-03-23", stops: [onRoute, offRoute] },
  { date: "2026-03-24", stops: [], blocked: true },
  { date: "2026-03-25", stops: [] },
];

function renderBoard(selectedDate?: string, onMoveStop: jest.Mock = jest.fn()) {
  render(
    <ScheduleDndProvider
      stops={[onRoute, offRoute, queued]}
      onMoveStop={onMoveStop}
    >
      <WeekBoard days={DAYS} selectedDate={selectedDate} />
      <ToScheduleSidebar stops={[queued]} draggable />
    </ScheduleDndProvider>
  );
  return onMoveStop;
}

const card = (name: string) =>
  screen.getAllByText(name)[0].closest<HTMLElement>("[data-slot=stop-card]")!;

function mouseDrag(name: string, to: { x: number; y: number }) {
  const from = card(name);
  const [left, top] = rectFor(from);
  fireEvent.mouseDown(from, {
    button: 0,
    clientX: left + 20,
    clientY: top + 20,
  });
  fireEvent.mouseMove(document, { clientX: left + 30, clientY: top + 30 });
  fireEvent.mouseMove(document, { clientX: to.x, clientY: to.y });
  fireEvent.mouseUp(document, { clientX: to.x, clientY: to.y });
}

// dnd-kit swallows the click right after a pointer drag until the next tick,
// and the drag overlay settles a frame later.
const nextTick = () =>
  act(async () => new Promise((resolve) => setTimeout(resolve, 20)));

const WED = { x: 700, y: 300 };
const TUE_BLOCKED = { x: 400, y: 300 };

describe("WeekBoard", () => {
  it("moves a stop that isn't on a route straight away", async () => {
    const onMoveStop = renderBoard();
    mouseDrag("James Chen", WED);
    await nextTick();
    expect(onMoveStop).toHaveBeenCalledWith({
      stopId: "s2",
      from: "2026-03-23",
      to: "2026-03-25",
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("schedules a stop dragged in from the To Schedule panel", async () => {
    const onMoveStop = renderBoard();
    mouseDrag("Aisha Mohamed", WED);
    await nextTick();
    expect(onMoveStop).toHaveBeenCalledWith({
      stopId: "q1",
      from: null,
      to: "2026-03-25",
    });
  });

  it("refuses drops on a blocked day", async () => {
    const onMoveStop = renderBoard();
    mouseDrag("James Chen", TUE_BLOCKED);
    await nextTick();
    expect(onMoveStop).not.toHaveBeenCalled();
  });

  it("asks before moving a stop that's on a route, then moves it", async () => {
    const onMoveStop = renderBoard();
    mouseDrag("Maria Lopez", WED);
    await nextTick();

    const dialog = screen.getByRole("dialog", {
      name: "Move Maria Lopez to Wed, Mar 25?",
    });
    expect(
      within(dialog).getByText("Assigned to Route 1 on Mon, Mar 23")
    ).toBeInTheDocument();
    expect(onMoveStop).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Move stop" }));
    expect(onMoveStop).toHaveBeenCalledWith({
      stopId: "s1",
      from: "2026-03-23",
      to: "2026-03-25",
    });
  });

  it("shows a Stop moved toast after confirming a move off a route", async () => {
    renderBoard();
    mouseDrag("Maria Lopez", WED);
    await nextTick();
    fireEvent.click(screen.getByRole("button", { name: "Move stop" }));

    // dnd-kit has its own status region, so find the toast by its slot.
    // It waits for onMoveStop's result, so it shows a tick later.
    const toast = (
      await screen.findByText("Stop moved to Wed, Mar 25")
    ).closest('[data-slot="toast"]');
    expect(toast).toHaveAttribute("role", "status");
    expect(toast).toHaveTextContent(
      "Maria Lopez was removed from Route 1 on Mon, Mar 23 and now needs a route for Wed, Mar 25."
    );
  });

  it("shows no Stop moved toast when the move fails", async () => {
    renderBoard(undefined, jest.fn().mockRejectedValue(new Error("409")));
    mouseDrag("Maria Lopez", WED);
    await nextTick();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Move stop" }));
    });

    expect(
      screen.queryByText("Stop moved to Wed, Mar 25")
    ).not.toBeInTheDocument();
  });

  it("marks a stop moved off its route as needing a route", () => {
    const moved = {
      ...stop("m1", "Ana Silva", "2026-03-25"),
      movedFrom: "2026-03-23",
    };
    render(
      <ScheduleDndProvider stops={[moved]} onMoveStop={jest.fn()}>
        <WeekBoard days={[{ date: "2026-03-25", stops: [moved] }]} />
      </ScheduleDndProvider>
    );
    expect(
      screen.getByText("Moved from Mon • needs a route")
    ).toBeInTheDocument();
    expect(card("Ana Silva")).toHaveClass("border-primary");
  });

  it("drops the needs-a-route note once the stop is on a route again", () => {
    expect(
      movedNote({
        ...stop("m2", "Ana Silva", "2026-03-25", 2),
        movedFrom: "2026-03-23",
      })
    ).toBeNull();
  });

  it("shows no toast when the move is cancelled", async () => {
    renderBoard();
    mouseDrag("Maria Lopez", WED);
    await nextTick();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText(/Stop moved to/)).not.toBeInTheDocument();
  });

  it("leaves the stop where it was when the move is cancelled", async () => {
    const onMoveStop = renderBoard();
    mouseDrag("Maria Lopez", WED);
    await nextTick();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onMoveStop).not.toHaveBeenCalled();
    expect(
      within(
        // The closing dialog can briefly hide the page from the a11y tree.
        screen.getByRole("list", { name: "Stops on Mon, Mar 23", hidden: true })
      ).getByText("Maria Lopez")
    ).toBeInTheDocument();
  });

  it("moves a stop with the keyboard, skipping the blocked day", async () => {
    const onMoveStop = renderBoard();
    const james = card("James Chen");
    james.focus();
    fireEvent.keyDown(james, { code: "Space" });
    await nextTick();
    fireEvent.keyDown(document, { code: "ArrowRight" });
    await nextTick();
    fireEvent.keyDown(document, { code: "Space" });
    await nextTick();

    expect(onMoveStop).toHaveBeenCalledWith({
      stopId: "s2",
      from: "2026-03-23",
      to: "2026-03-25",
    });
  });

  it("scrolls the selected day's column into view", () => {
    const scrollIntoView = jest.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    renderBoard("2026-03-25");
    expect(scrollIntoView).toHaveBeenCalled();
    expect(scrollIntoView.mock.contexts[0]).toHaveAttribute(
      "data-day",
      "2026-03-25"
    );
  });
});
