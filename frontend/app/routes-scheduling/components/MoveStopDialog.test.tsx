import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { MoveStopDialog } from "./MoveStopDialog";

function renderDialog() {
  const props = {
    onOpenChange: jest.fn(),
    onConfirm: jest.fn(),
    onCancel: jest.fn(),
  };
  render(
    <MoveStopDialog
      open
      donorName="Maria Lopez"
      fromDate="2026-03-23"
      toDate={new Date(2026, 2, 25)}
      routeNumber={1}
      {...props}
    />
  );
  return props;
}

describe("MoveStopDialog", () => {
  it("names the donor, the new day and the route it's leaving", () => {
    renderDialog();
    expect(
      screen.getByRole("dialog", { name: "Move Maria Lopez to Wed, Mar 25?" })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Assigned to Route 1 on Mon, Mar 23")
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /remove it from Route 1 and erase its route details for Mon, Mar 23/
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("confirms the move and closes", () => {
    const { onConfirm, onCancel, onOpenChange } = renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Move stop" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("cancels without moving", () => {
    const { onConfirm, onCancel, onOpenChange } = renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("treats closing with the X as cancel", () => {
    const { onCancel, onConfirm } = renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
