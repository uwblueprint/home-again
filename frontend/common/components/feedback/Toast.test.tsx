import { act, render, screen } from "@testing-library/react";

import { Toast } from "@/common/components/feedback/Toast";

describe("Toast", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("renders nothing when closed", () => {
    render(
      <Toast open={false} onOpenChange={jest.fn()}>
        Saved
      </Toast>
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("announces its message when open", () => {
    render(
      <Toast open onOpenChange={jest.fn()}>
        Password successfully reset
      </Toast>
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Password successfully reset"
    );
  });

  it("asks to close after the duration", () => {
    const onOpenChange = jest.fn();
    render(
      <Toast open onOpenChange={onOpenChange} duration={3000}>
        Saved
      </Toast>
    );

    act(() => jest.advanceTimersByTime(2999));
    expect(onOpenChange).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(1));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows a title over a muted description", () => {
    render(
      <Toast
        open
        onOpenChange={jest.fn()}
        variant="default"
        position="bottom-right"
        title="Stop moved to Wed, Mar 25"
      >
        Maria Lopez now needs a route.
      </Toast>
    );
    const toast = screen.getByRole("status");
    expect(toast).toHaveClass("bottom-lg", "bg-card");
    expect(screen.getByText("Stop moved to Wed, Mar 25")).toHaveClass(
      "font-medium"
    );
    expect(screen.getByText("Maria Lopez now needs a route.")).toHaveClass(
      "text-muted-foreground"
    );
  });

  it("keeps the success toast in the top right by default", () => {
    render(
      <Toast open onOpenChange={jest.fn()}>
        Saved
      </Toast>
    );
    expect(screen.getByRole("status")).toHaveClass("top-lg");
  });

  it("stays open when duration is null", () => {
    const onOpenChange = jest.fn();
    render(
      <Toast open onOpenChange={onOpenChange} duration={null}>
        Saved
      </Toast>
    );
    act(() => jest.advanceTimersByTime(60000));
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
