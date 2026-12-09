import { fireEvent, render, screen } from "@testing-library/react";

import {
  CancelInviteDialog,
  DeleteExpiredInviteDialog,
  ResendInviteDialog,
} from "./InviteConfirmDialogs";

const names = { firstName: "Jane", lastName: "Doe" };

describe("ResendInviteDialog", () => {
  it("confirms, then shows the Invite resent notice", async () => {
    const onConfirm = jest.fn().mockResolvedValue(undefined);
    render(
      <ResendInviteDialog
        open
        onOpenChange={jest.fn()}
        onConfirm={onConfirm}
        {...names}
      />
    );

    expect(screen.getByText("Resend invite?")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Are you sure you want to resend the invite to Jane Doe?"
      )
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(await screen.findByText("Invite resent")).toBeInTheDocument();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("stays on the confirmation with an error when the request fails", async () => {
    render(
      <ResendInviteDialog
        open
        onOpenChange={jest.fn()}
        onConfirm={jest.fn().mockRejectedValue(new Error("nope"))}
        {...names}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't resend this invite. Please try again."
    );
    expect(screen.getByText("Resend invite?")).toBeInTheDocument();
    expect(screen.queryByText("Invite resent")).not.toBeInTheDocument();
  });

  it("closes from Cancel without resending", () => {
    const onOpenChange = jest.fn();
    const onConfirm = jest.fn();
    render(
      <ResendInviteDialog
        open
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
        {...names}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe("CancelInviteDialog", () => {
  it("confirms, then shows the Admin invite cancelled notice", async () => {
    const onConfirm = jest.fn().mockResolvedValue(undefined);
    render(
      <CancelInviteDialog
        open
        onOpenChange={jest.fn()}
        onConfirm={onConfirm}
        {...names}
      />
    );

    expect(screen.getByText("Cancel admin invite?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(
      await screen.findByText("Admin invite cancelled")
    ).toBeInTheDocument();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe("DeleteExpiredInviteDialog", () => {
  it("deletes, then shows the Invite deleted notice", async () => {
    const onDelete = jest.fn().mockResolvedValue(undefined);
    const onResend = jest.fn();
    render(
      <DeleteExpiredInviteDialog
        open
        onOpenChange={jest.fn()}
        onResend={onResend}
        onDelete={onDelete}
        {...names}
      />
    );

    expect(screen.getByText("Delete expired invite?")).toBeInTheDocument();
    expect(
      screen.getByText("You may also choose to resend the invite to Jane Doe.")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("Invite deleted")).toBeInTheDocument();
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onResend).not.toHaveBeenCalled();
  });

  it("resends instead, then shows the Invite resent notice", async () => {
    const onResend = jest.fn().mockResolvedValue(undefined);
    const onDelete = jest.fn();
    render(
      <DeleteExpiredInviteDialog
        open
        onOpenChange={jest.fn()}
        onResend={onResend}
        onDelete={onDelete}
        {...names}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Resend" }));

    expect(await screen.findByText("Invite resent")).toBeInTheDocument();
    expect(onResend).toHaveBeenCalledTimes(1);
    expect(onDelete).not.toHaveBeenCalled();
  });
});
