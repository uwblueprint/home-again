import { act, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { SchedulingDndContext } from "./SchedulingDndContext";
import { useDraggableStop, useDroppableDay } from "./hooks";
import type { StopMove } from "./types";

// jsdom has no layout, so give each element a fake box from data-rect
// ("left,top,width,height"). dnd-kit measures these to find drop targets.
const originalGetRect = Element.prototype.getBoundingClientRect;
beforeAll(() => {
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const box = (this as HTMLElement).dataset?.rect;
    const [left, top, width, height] = box
      ? box.split(",").map(Number)
      : [0, 0, 0, 0];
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

function Stop({ id, from, rect }: { id: string; from: string; rect: string }) {
  const { dragProps } = useDraggableStop({ stopId: id, label: id, from });
  return (
    <div data-rect={rect} {...dragProps}>
      {id}
    </div>
  );
}

function Day({
  id,
  rect,
  blocked = false,
  children,
}: {
  id: string;
  rect: string;
  blocked?: boolean;
  children?: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppableDay({
    dayId: id,
    label: id,
    blocked,
  });
  return (
    <section
      ref={setNodeRef}
      data-rect={rect}
      data-testid={id}
      data-over={isOver || undefined}
    >
      {children}
    </section>
  );
}

/** Mon | Tue (blocked) | Wed, with one stop on Mon. */
function Board({ onMoveStop }: { onMoveStop: (move: StopMove) => void }) {
  return (
    <SchedulingDndContext onMoveStop={onMoveStop}>
      <Day id="2026-03-23" rect="0,0,200,600">
        <Stop id="stop-1" from="2026-03-23" rect="10,50,180,80" />
      </Day>
      <Day id="2026-03-24" rect="220,0,200,600" blocked />
      <Day id="2026-03-25" rect="440,0,200,600" />
    </SchedulingDndContext>
  );
}

const nextTick = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

function mouseDrag(to: { x: number; y: number }) {
  const stop = screen.getByText("stop-1");
  fireEvent.mouseDown(stop, { button: 0, clientX: 100, clientY: 90 });
  fireEvent.mouseMove(document, { clientX: 110, clientY: 95 });
  fireEvent.mouseMove(document, { clientX: to.x, clientY: to.y });
  fireEvent.mouseUp(document, { clientX: to.x, clientY: to.y });
}

describe("SchedulingDndContext", () => {
  it("moves a stop to another day with the mouse", () => {
    const onMoveStop = jest.fn();
    render(<Board onMoveStop={onMoveStop} />);

    mouseDrag({ x: 540, y: 300 });

    expect(onMoveStop).toHaveBeenCalledWith({
      stopId: "stop-1",
      from: "2026-03-23",
      to: "2026-03-25",
    });
  });

  it("does nothing when a stop is dropped on a blocked day", () => {
    const onMoveStop = jest.fn();
    render(<Board onMoveStop={onMoveStop} />);

    mouseDrag({ x: 320, y: 300 });

    expect(onMoveStop).not.toHaveBeenCalled();
  });

  it("does nothing when dropped over a blocked day next to another day", () => {
    const onMoveStop = jest.fn();
    render(<Board onMoveStop={onMoveStop} />);

    // The right edge of the blocked Tuesday, nearest Wednesday's column.
    mouseDrag({ x: 415, y: 300 });

    expect(onMoveStop).not.toHaveBeenCalled();
  });

  it("does nothing when dropped between columns", () => {
    const onMoveStop = jest.fn();
    render(<Board onMoveStop={onMoveStop} />);

    mouseDrag({ x: 430, y: 300 });

    expect(onMoveStop).not.toHaveBeenCalled();
  });

  it("does nothing when a stop is dropped back on its own day", () => {
    const onMoveStop = jest.fn();
    render(<Board onMoveStop={onMoveStop} />);

    mouseDrag({ x: 120, y: 400 });

    expect(onMoveStop).not.toHaveBeenCalled();
  });

  it("moves a stop with the keyboard, skipping blocked days", async () => {
    const onMoveStop = jest.fn();
    render(<Board onMoveStop={onMoveStop} />);
    const stop = screen.getByText("stop-1");

    stop.focus();
    fireEvent.keyDown(stop, { code: "Space" });
    await nextTick();
    fireEvent.keyDown(document, { code: "ArrowRight" });
    await nextTick();
    fireEvent.keyDown(document, { code: "Space" });

    expect(onMoveStop).toHaveBeenCalledWith({
      stopId: "stop-1",
      from: "2026-03-23",
      to: "2026-03-25",
    });
  });

  it("cancels a keyboard drag with escape", async () => {
    const onMoveStop = jest.fn();
    render(<Board onMoveStop={onMoveStop} />);
    const stop = screen.getByText("stop-1");

    stop.focus();
    fireEvent.keyDown(stop, { code: "Space" });
    await nextTick();
    fireEvent.keyDown(document, { code: "ArrowRight" });
    await nextTick();
    fireEvent.keyDown(document, { code: "Escape" });

    expect(onMoveStop).not.toHaveBeenCalled();
  });

  it("marks the stop as a draggable button for screen readers", () => {
    render(<Board onMoveStop={jest.fn()} />);
    const stop = screen.getByText("stop-1");
    expect(stop).toHaveAttribute("role", "button");
    expect(stop).toHaveAttribute("aria-roledescription", "draggable stop");
    expect(stop).toHaveAttribute("tabindex", "0");
  });
});
