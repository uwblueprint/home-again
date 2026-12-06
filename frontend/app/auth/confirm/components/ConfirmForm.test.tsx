import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import ConfirmForm from "@/app/auth/confirm/components/ConfirmForm";

const replace = jest.fn();
const verifyOtp = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: jest.fn() }),
}));

jest.mock("@/common/lib/supabaseClient", () => ({
  supabase: {
    auth: {
      verifyOtp: (...args: unknown[]) => verifyOtp(...args),
    },
  },
}));

describe("ConfirmForm", () => {
  beforeEach(() => {
    replace.mockReset();
    verifyOtp.mockReset();
  });

  it("does not verify on load", () => {
    render(
      <ConfirmForm
        tokenHash="abc"
        type="invite"
        next="/set-password"
      />
    );

    expect(verifyOtp).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });

  it("verifies and redirects on success", async () => {
    verifyOtp.mockResolvedValue({ data: { session: {} }, error: null });

    render(
      <ConfirmForm
        tokenHash="invite-hash"
        type="invite"
        next="/set-password"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => {
      expect(verifyOtp).toHaveBeenCalledWith({
        token_hash: "invite-hash",
        type: "invite",
      });
      expect(replace).toHaveBeenCalledWith("/set-password");
    });
  });

  it("shows an error when the link is expired or used", async () => {
    verifyOtp.mockResolvedValue({
      data: { session: null },
      error: { message: "Token has expired or is invalid" },
    });

    render(
      <ConfirmForm
        tokenHash="stale-hash"
        type="recovery"
        next="/set-password"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(
      await screen.findByText(
        "This link has expired or was already used. Request a new one to continue."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Request a new reset link" })
    ).toHaveAttribute("href", "/reset-password");
    expect(replace).not.toHaveBeenCalled();
  });

  it("ignores an absolute next URL after success", async () => {
    verifyOtp.mockResolvedValue({ data: { session: {} }, error: null });

    render(
      <ConfirmForm
        tokenHash="invite-hash"
        type="invite"
        next="https://evil.com"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/set-password");
    });
  });

  it("shows an invalid-link error when params are missing", () => {
    render(<ConfirmForm tokenHash={null} type={null} next={null} />);

    expect(
      screen.getByText("This link is invalid. Request a new one to continue.")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    expect(verifyOtp).not.toHaveBeenCalled();
  });
});
