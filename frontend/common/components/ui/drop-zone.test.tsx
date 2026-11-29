import { createRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { DropZone } from "./drop-zone";

describe("DropZone", () => {
  it("renders its label in a non-interactive box by default", () => {
    render(<DropZone>Drag and drop to schedule</DropZone>);
    expect(screen.getByText("Drag and drop to schedule")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("marks itself active while something hovers it", () => {
    const { rerender } = render(<DropZone>Drop here</DropZone>);
    const box = screen.getByText("Drop here");
    expect(box).not.toHaveAttribute("data-active");

    rerender(<DropZone isActive>Drop here</DropZone>);
    expect(box).toHaveAttribute("data-active", "true");
  });

  it("becomes a button when clickable", () => {
    const onClick = jest.fn();
    render(<DropZone onClick={onClick}>Add a stop</DropZone>);

    fireEvent.click(screen.getByRole("button", { name: "Add a stop" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("passes the ref through so it can be registered as a droppable", () => {
    const ref = createRef<HTMLElement>();
    render(<DropZone ref={ref}>Drop here</DropZone>);
    expect(ref.current).toBe(screen.getByText("Drop here"));
  });

  it("forwards native drag handlers", () => {
    const onDragOver = jest.fn();
    render(<DropZone onDragOver={onDragOver}>Drop files</DropZone>);

    fireEvent.dragOver(screen.getByText("Drop files"));

    expect(onDragOver).toHaveBeenCalled();
  });
});
