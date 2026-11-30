"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshCcwIcon } from "lucide-react";

import { Button } from "@/common/components/ui/button";

import { RoleChangeCard } from "./RoleChangeCard";
import { StatusCard } from "./StatusCard";
import { ADMIN_ROLE_LABELS, type AdminRole } from "./types";

const CHANGE_FAILED_MESSAGE =
  "Couldn't change this admin's role. Please try again.";

type RoleChange = {
  firstName: string;
  lastName: string;
  role: AdminRole;
};

type ChangeRoleDialogProps = RoleChange & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Performs the role change. Resolve to show the "Role change successful"
   * view; reject to stay on the confirmation with an error.
   */
  onConfirm: () => Promise<void>;
};

/**
 * "Change to [role]?" confirmation, then a "Role change successful" notice
 * once `onConfirm` resolves. Render it once per page (not per table row).
 *
 * The name and role are frozen when Confirm is pressed, so the notice still
 * reads correctly if the caller's data refetches and the props change (e.g.
 * `role` computed as "the other role" flips once the change lands).
 */
function ChangeRoleDialog({
  open,
  onOpenChange,
  firstName,
  lastName,
  role,
  onConfirm,
}: ChangeRoleDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [isChanged, setIsChanged] = useState(false);
  /** What was confirmed. Null until Confirm is pressed, or after a failure. */
  const [confirmed, setConfirmed] = useState<RoleChange | null>(null);

  // Start fresh every time the dialog is opened.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setError(null);
      setIsPending(false);
      setIsChanged(false);
      setConfirmed(null);
    }
  }

  // Bumped each time the dialog closes, so a request still running from an
  // earlier opening can't change what a later opening shows.
  const sessionRef = useRef(0);
  useEffect(() => {
    if (!open) sessionRef.current += 1;
  }, [open]);

  const shown = confirmed ?? { firstName, lastName, role };
  const roleLabel = ADMIN_ROLE_LABELS[shown.role];
  const article = shown.role === "admin" ? "an" : "a";

  const handleConfirmOpenChange = (next: boolean) => {
    if (!next && isPending) return;
    onOpenChange(next);
  };

  const handleConfirm = async () => {
    if (isPending) return;
    const session = sessionRef.current;
    setError(null);
    setIsPending(true);
    setConfirmed({ firstName, lastName, role });
    try {
      await onConfirm();
      if (session !== sessionRef.current) return;
      setIsChanged(true);
    } catch {
      if (session !== sessionRef.current) return;
      setError(CHANGE_FAILED_MESSAGE);
      setConfirmed(null);
    } finally {
      if (session === sessionRef.current) setIsPending(false);
    }
  };

  return (
    <>
      <StatusCard
        open={open && !isChanged}
        onOpenChange={handleConfirmOpenChange}
        icon={
          <RefreshCcwIcon
            aria-hidden="true"
            className="size-8 text-muted-foreground"
          />
        }
        title={`Change to ${roleLabel}?`}
        message={
          <>
            Are you sure you want to make {shown.firstName} {shown.lastName}{" "}
            {article} {roleLabel}?
            {error ? (
              <span role="alert" className="mt-xs block text-destructive">
                {error}
              </span>
            ) : null}
          </>
        }
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            {/* Stays focusable while saving so keyboard focus isn't dropped. */}
            <Button
              type="button"
              disabled={isPending}
              focusableWhenDisabled
              className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
              onClick={handleConfirm}
            >
              {isPending ? "Changing…" : "Confirm"}
            </Button>
          </>
        }
      />

      <RoleChangeCard
        firstName={shown.firstName}
        lastName={shown.lastName}
        role={shown.role}
        open={open && isChanged}
        onOpenChange={onOpenChange}
      />
    </>
  );
}

export { ChangeRoleDialog };
export type { ChangeRoleDialogProps };
