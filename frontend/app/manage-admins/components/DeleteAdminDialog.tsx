"use client";

import { useId, useState, type FormEvent } from "react";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/common/components/ui/alert-dialog";
import { Button } from "@/common/components/ui/button";
import { Input, InputError } from "@/common/components/ui/input";

import { AdminDeletedCard } from "./AdminDeletedCard";

const EMAIL_MISMATCH_MESSAGE = "Emails do not match. Please try again.";
const DELETE_FAILED_MESSAGE = "Couldn't remove this admin. Please try again.";

type DeleteAdminDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Shown in the success message. */
  firstName: string;
  lastName: string;
  /** The email the user must type to confirm the deletion. */
  email: string;
  /**
   * Performs the deletion once the typed email matches. Resolve to show the
   * "Admin deleted" view; reject to stay on the form with an error.
   */
  onConfirm: () => Promise<void>;
};

const normalizeEmail = (email: string) => email.trim().toLowerCase();

/**
 * "Delete admin" flow: a type-the-email confirmation form, then an
 * "Admin deleted" notice once `onConfirm` resolves. Render it once per page
 * (not per table row) so the success view survives the row being removed.
 */
function DeleteAdminDialog({
  open,
  onOpenChange,
  firstName,
  lastName,
  email: adminEmail,
  onConfirm,
}: DeleteAdminDialogProps) {
  const inputId = useId();
  const errorId = useId();

  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);

  // Start fresh every time the dialog is opened.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setEmail("");
      setError(null);
      setIsPending(false);
      setIsDeleted(false);
    }
  }

  const handleFormOpenChange = (next: boolean) => {
    if (!next && isPending) return;
    onOpenChange(next);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending) return;

    if (normalizeEmail(email) !== normalizeEmail(adminEmail)) {
      setError(EMAIL_MISMATCH_MESSAGE);
      return;
    }

    setError(null);
    setIsPending(true);
    try {
      await onConfirm();
      setIsDeleted(true);
    } catch {
      setError(DELETE_FAILED_MESSAGE);
    } finally {
      setIsPending(false);
    }
  };

  const canSubmit = email.trim() !== "" && error === null && !isPending;

  return (
    <>
      <AlertDialog
        open={open && !isDeleted}
        onOpenChange={handleFormOpenChange}
      >
        <AlertDialogContent className="sm:max-w-120">
          <AlertDialogTitle>Delete admin</AlertDialogTitle>
          <AlertDialogDescription className="text-paragraph-small text-muted-foreground">
            To confirm you want to remove this admin, enter the full email
            address of the admin.
          </AlertDialogDescription>

          <form
            noValidate
            onSubmit={handleSubmit}
            className="flex w-full flex-col gap-md"
          >
            <div className="flex flex-col gap-2xs">
              <Input
                id={inputId}
                type="email"
                autoComplete="off"
                aria-label="Admin email address"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                value={email}
                disabled={isPending}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError(null);
                }}
              />
              {error ? <InputError id={errorId}>{error}</InputError> : null}
            </div>

            <AlertDialogFooter>
              <Button
                type="button"
                variant="secondary"
                disabled={isPending}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={!canSubmit}
                className="disabled:bg-[var(--unofficial-border-4)] disabled:opacity-100"
              >
                {isPending ? "Removing…" : "Remove admin"}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>

      <AdminDeletedCard
        firstName={firstName}
        lastName={lastName}
        open={open && isDeleted}
        onOpenChange={onOpenChange}
      />
    </>
  );
}

export { DeleteAdminDialog };
export type { DeleteAdminDialogProps };
