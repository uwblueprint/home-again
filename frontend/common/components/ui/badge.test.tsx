import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { CountBadge } from "./badge";

describe("CountBadge", () => {
  it("shows the count in the pink default state", () => {
    render(<CountBadge count={4} />);
    const badge = screen.getByText("4");
    expect(badge).toHaveClass("bg-(--brand-purples-100)", "text-primary");
  });

  it("turns grey at zero", () => {
    render(<CountBadge count={0} />);
    const badge = screen.getByText("0");
    expect(badge).toHaveClass("bg-secondary", "text-muted-foreground");
    expect(badge).not.toHaveClass("bg-(--brand-purples-100)");
  });

  it("fills when selected", () => {
    render(<CountBadge count={0} selected />);
    const badge = screen.getByText("0");
    expect(badge).toHaveClass("bg-primary", "text-primary-foreground");
    expect(badge).not.toHaveClass("bg-secondary");
  });

  it("keeps the same fixed size for 1- and 2-digit counts", () => {
    render(
      <>
        <CountBadge count={4} />
        <CountBadge count={12} />
      </>
    );
    expect(screen.getByText("4")).toHaveClass("size-6");
    expect(screen.getByText("12")).toHaveClass("size-6");
  });

  it("caps large counts at 99+", () => {
    render(<CountBadge count={140} />);
    expect(screen.getByText("99+")).toBeInTheDocument();
  });

  it("replaces the count with a ban icon when blocked", () => {
    render(<CountBadge count={4} blocked />);
    expect(screen.getByRole("img", { name: "Blocked" })).toBeInTheDocument();
    expect(screen.queryByText("4")).not.toBeInTheDocument();
  });
});
