import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { addDays, format } from "date-fns";

import { BlockAvailabilityDialog } from "./BlockAvailabilityDialog";

// Future dates, so they aren't disabled as "before today".
const START = addDays(new Date(), 10);
const END = addDays(new Date(), 14);
const iso = (date: Date) => format(date, "yyyy-MM-dd");

function renderDialog(
  props: Partial<React.ComponentProps<typeof BlockAvailabilityDialog>> = {}
) {
  const handlers = {
    onOpenChange: jest.fn(),
    onSave: jest.fn(),
    onDelete: jest.fn(),
  };
  render(<BlockAvailabilityDialog open {...handlers} {...props} />);
  return handlers;
}

const saveButton = () => screen.getByRole("button", { name: "Save Block" });

describe("BlockAvailabilityDialog", () => {
  it("starts empty in create mode with Save disabled", () => {
    renderDialog();
    expect(
      screen.getByRole("dialog", { name: "Block Availability" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Date")).toHaveTextContent("Pick a date");
    expect(saveButton()).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: /Delete Block/ })
    ).not.toBeInTheDocument();
    expect(screen.getByText("0/30 Characters")).toBeInTheDocument();
  });

  it("enables Save once a date is picked", () => {
    const { onSave } = renderDialog();
    fireEvent.click(screen.getByLabelText("Date"));
    const calendar = screen.getByRole("grid");
    const firstEnabled = within(calendar)
      .getAllByRole("button")
      .find((day) => !day.hasAttribute("disabled"))!;
    fireEvent.click(firstEnabled);

    expect(saveButton()).toBeEnabled();
    fireEvent.click(saveButton());
    const [{ startDate, endDate, reason }] = onSave.mock.calls[0];
    expect(startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(endDate).toBe(startDate);
    expect(reason).toBe("");
  });

  it("opens an existing range in edit mode, filled in", () => {
    renderDialog({
      block: {
        startDate: iso(START),
        endDate: iso(END),
        reason: "Team is out of office",
      },
    });
    expect(
      screen.getByRole("dialog", { name: "Edit Blocked Availability" })
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Date Range" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.getByLabelText("Start Date")).toHaveTextContent(
      format(START, "MMMM d, yyyy")
    );
    expect(screen.getByLabelText("End Date")).toHaveTextContent(
      format(END, "MMMM d, yyyy")
    );
    expect(screen.getByDisplayValue("Team is out of office")).toBeVisible();
    expect(screen.getByText("21/30 Characters")).toBeInTheDocument();
  });

  it("saves the edited range with a trimmed reason", () => {
    const { onSave } = renderDialog({
      block: { startDate: iso(START), endDate: iso(END), reason: null },
    });
    fireEvent.change(screen.getByLabelText("Add a Reason (optional)"), {
      target: { value: "  Holiday  " },
    });
    fireEvent.click(saveButton());
    expect(onSave).toHaveBeenCalledWith({
      startDate: iso(START),
      endDate: iso(END),
      reason: "Holiday",
    });
  });

  it("saves a single date when switched from range to single", () => {
    const { onSave } = renderDialog({
      block: { startDate: iso(START), endDate: iso(END) },
    });
    fireEvent.click(screen.getByRole("tab", { name: "Single Date" }));
    expect(screen.queryByLabelText("End Date")).not.toBeInTheDocument();
    fireEvent.click(saveButton());
    expect(onSave).toHaveBeenCalledWith({
      startDate: iso(START),
      endDate: iso(START),
      reason: "",
    });
  });

  it("deletes the block in edit mode", () => {
    const { onDelete, onSave } = renderDialog({
      block: { startDate: iso(START), endDate: iso(START) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Delete Block" }));
    expect(onDelete).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("stops the reason at 30 characters", () => {
    renderDialog();
    expect(screen.getByLabelText("Add a Reason (optional)")).toHaveAttribute(
      "maxLength",
      "30"
    );
  });
});
