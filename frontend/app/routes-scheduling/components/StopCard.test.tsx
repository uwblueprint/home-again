import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";

import { StopCard, type StopCardStop } from "./StopCard";

const stop: StopCardStop = {
  id: "stop-1",
  donorName: "Maria Lopez",
  requestId: "DR-1042",
  type: "dropoff",
  items: [
    { name: "Bed Frame", quantity: 2 },
    { name: "Mattress", quantity: 2 },
    { name: "Tables", quantity: 3 },
  ],
};

describe("StopCard", () => {
  it("shows the donor, request ID, type and item tags", () => {
    render(<StopCard stop={stop} />);

    expect(screen.getByText("Maria Lopez")).toBeInTheDocument();
    expect(screen.getByText("DR-1042")).toBeInTheDocument();
    expect(screen.getByText("Dropoff")).toBeInTheDocument();
    const items = within(screen.getByRole("list", { name: "Items" }));
    expect(items.getByText("(2) Bed Frame")).toBeInTheDocument();
    expect(items.getByText("(3) Tables")).toBeInTheDocument();
  });

  it("has no Add button in the card variant", () => {
    render(<StopCard stop={stop} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("summarises items on one line in the row variant", () => {
    render(<StopCard stop={stop} variant="row" />);
    expect(
      screen.getByText("2 bed frame, 2 mattress, 3 tables")
    ).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Items" })).toBeNull();
  });

  it("lists items as tags in the stacked variant", () => {
    render(<StopCard stop={stop} variant="stacked" />);
    expect(screen.getByRole("list", { name: "Items" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Maria Lopez" }));
  });

  it("toggles between Add and Unadd", () => {
    const onSelectedChange = jest.fn();
    const { rerender } = render(
      <StopCard stop={stop} variant="row" onSelectedChange={onSelectedChange} />
    );

    const add = screen.getByRole("button", { name: "Add Maria Lopez" });
    expect(add).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(add);
    expect(onSelectedChange).toHaveBeenCalledWith(true);

    rerender(
      <StopCard
        stop={stop}
        variant="row"
        selected
        onSelectedChange={onSelectedChange}
      />
    );
    const unadd = screen.getByRole("button", { name: "Unadd Maria Lopez" });
    expect(unadd).toHaveAttribute("aria-pressed", "true");
    expect(unadd).toHaveTextContent("Unadd");
    fireEvent.click(unadd);
    expect(onSelectedChange).toHaveBeenLastCalledWith(false);
  });

  it("marks itself while dragging", () => {
    render(<StopCard stop={stop} isDragging />);
    expect(
      screen.getByText("Maria Lopez").closest("[data-slot=stop-card]")
    ).toHaveAttribute("data-dragging", "true");
  });

  it("shows a plum note with a plum border", () => {
    render(<StopCard stop={stop} note="Moved from Mon • needs a route" />);
    expect(screen.getByText("Moved from Mon • needs a route")).toHaveClass(
      "text-primary"
    );
    expect(
      screen.getByText("Maria Lopez").closest("[data-slot=stop-card]")
    ).toHaveClass("border-primary");
  });

  it("labels pickups", () => {
    render(<StopCard stop={{ ...stop, type: "pickup" }} />);
    expect(screen.getByText("Pickup")).toBeInTheDocument();
  });

  it("shows items that share a name without a duplicate key warning", () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});
    render(
      <StopCard
        stop={{
          ...stop,
          items: [
            { name: "Chair", quantity: 2 },
            { name: "Chair", quantity: 1 },
          ],
        }}
      />
    );
    expect(screen.getByText("(2) Chair")).toBeInTheDocument();
    expect(screen.getByText("(1) Chair")).toBeInTheDocument();
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
