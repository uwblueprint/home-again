"use client";

import type { ReactNode } from "react";
import { SendIcon, Trash2Icon, UserRoundXIcon } from "lucide-react";

import { Button } from "@/common/components/ui/button";
import { useConfirmFlow } from "@/app/manage-admins/hooks";

import { AdminInviteCard } from "./AdminInviteCard";
import { InviteDeletedCard } from "./InviteDeletedCard";
import { InviteResentCard } from "./InviteResentCard";
import { StatusCard } from "./StatusCard";

type InviteDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  firstName: string;
  lastName: string;
};

/** Grey icon on the confirmation step, like `ChangeRoleDialog`'s. */
const ICON_CLASS = "size-8 text-muted-foreground";

function ConfirmMessage({
  children,
  error,
}: {
  children: ReactNode;
  error: string | null;
}) {
  return (
    <>
      {children}
      {error ? (
        <span role="alert" className="mt-xs block text-destructive">
          {error}
        </span>
      ) : null}
    </>
  );
}

/** Primary button that stays focusable while saving, so focus isn't dropped. */
function PendingButton({
  pending,
  disabled,
  label,
  pendingLabel,
  variant,
  onClick,
}: {
  pending: boolean;
  disabled: boolean;
  label: string;
  pendingLabel: string;
  variant?: "default" | "secondary";
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant={variant}
      disabled={disabled}
      focusableWhenDisabled
      className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
      onClick={onClick}
    >
      {pending ? pendingLabel : label}
    </Button>
  );
}

type ResendInviteDialogProps = InviteDialogProps & {
  /** Resends the invite. Resolve to show "Invite resent"; reject to stay. */
  onConfirm: () => Promise<void>;
};

/**
 * "Resend invite?" confirmation for a pending invite, then "Invite resent".
 * Render it once per page (not per table row).
 */
function ResendInviteDialog({
  open,
  onOpenChange,
  firstName,
  lastName,
  onConfirm,
}: ResendInviteDialogProps) {
  const { error, pending, done, run } = useConfirmFlow<"resend">(
    open,
    "Couldn't resend this invite. Please try again."
  );

  return (
    <>
      <StatusCard
        open={open && !done}
        onOpenChange={(next) => {
          // Stay open while a request is running.
          if (!next && pending) return;
          onOpenChange(next);
        }}
        icon={<SendIcon aria-hidden="true" className={ICON_CLASS} />}
        title="Resend invite?"
        message={
          <ConfirmMessage error={error}>
            Are you sure you want to resend the invite to {firstName} {lastName}
            ?
          </ConfirmMessage>
        }
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={!!pending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <PendingButton
              pending={pending === "resend"}
              disabled={!!pending}
              label="Confirm"
              pendingLabel="Resending…"
              onClick={() => run("resend", onConfirm)}
            />
          </>
        }
      />

      <InviteResentCard
        firstName={firstName}
        lastName={lastName}
        open={open && done === "resend"}
        onOpenChange={onOpenChange}
      />
    </>
  );
}

type CancelInviteDialogProps = InviteDialogProps & {
  /**
   * Cancels the invite. Resolve to show "Admin invite cancelled"; reject to
   * stay.
   */
  onConfirm: () => Promise<void>;
};

/**
 * "Cancel admin invite?" confirmation for a pending invite, then "Admin
 * invite cancelled". Render it once per page (not per table row).
 */
function CancelInviteDialog({
  open,
  onOpenChange,
  firstName,
  lastName,
  onConfirm,
}: CancelInviteDialogProps) {
  const { error, pending, done, run } = useConfirmFlow<"cancel">(
    open,
    "Couldn't cancel this invite. Please try again."
  );

  return (
    <>
      <StatusCard
        open={open && !done}
        onOpenChange={(next) => {
          // Stay open while a request is running.
          if (!next && pending) return;
          onOpenChange(next);
        }}
        icon={<UserRoundXIcon aria-hidden="true" className={ICON_CLASS} />}
        title="Cancel admin invite?"
        message={
          <ConfirmMessage error={error}>
            Are you sure you want to cancel the invitation to {firstName}{" "}
            {lastName}?
          </ConfirmMessage>
        }
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={!!pending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <PendingButton
              pending={pending === "cancel"}
              disabled={!!pending}
              label="Confirm"
              pendingLabel="Cancelling…"
              onClick={() => run("cancel", onConfirm)}
            />
          </>
        }
      />

      <AdminInviteCard
        firstName={firstName}
        lastName={lastName}
        open={open && done === "cancel"}
        onOpenChange={onOpenChange}
      />
    </>
  );
}

type DeleteExpiredInviteDialogProps = InviteDialogProps & {
  /** Resends the invite. Resolve to show "Invite resent"; reject to stay. */
  onResend: () => Promise<void>;
  /** Deletes the invite. Resolve to show "Invite deleted"; reject to stay. */
  onDelete: () => Promise<void>;
};

/**
 * "Delete expired invite?" for an expired invite: Resend leads to "Invite
 * resent", Delete to "Invite deleted". Render it once per page (not per row).
 */
function DeleteExpiredInviteDialog({
  open,
  onOpenChange,
  firstName,
  lastName,
  onResend,
  onDelete,
}: DeleteExpiredInviteDialogProps) {
  const { error, pending, done, run } = useConfirmFlow<"resend" | "delete">(
    open,
    "Couldn't update this invite. Please try again."
  );

  return (
    <>
      <StatusCard
        open={open && !done}
        onOpenChange={(next) => {
          // Stay open while a request is running.
          if (!next && pending) return;
          onOpenChange(next);
        }}
        icon={<Trash2Icon aria-hidden="true" className={ICON_CLASS} />}
        title="Delete expired invite?"
        message={
          <ConfirmMessage error={error}>
            You may also choose to resend the invite to {firstName} {lastName}.
          </ConfirmMessage>
        }
        actions={
          <>
            <PendingButton
              variant="secondary"
              pending={pending === "resend"}
              disabled={!!pending}
              label="Resend"
              pendingLabel="Resending…"
              onClick={() => run("resend", onResend)}
            />
            <PendingButton
              pending={pending === "delete"}
              disabled={!!pending}
              label="Delete"
              pendingLabel="Deleting…"
              onClick={() => run("delete", onDelete)}
            />
          </>
        }
      />

      <InviteResentCard
        firstName={firstName}
        lastName={lastName}
        open={open && done === "resend"}
        onOpenChange={onOpenChange}
      />
      <InviteDeletedCard
        firstName={firstName}
        lastName={lastName}
        open={open && done === "delete"}
        onOpenChange={onOpenChange}
      />
    </>
  );
}

export { CancelInviteDialog, DeleteExpiredInviteDialog, ResendInviteDialog };
export type {
  CancelInviteDialogProps,
  DeleteExpiredInviteDialogProps,
  ResendInviteDialogProps,
};
