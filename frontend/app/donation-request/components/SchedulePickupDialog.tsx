"use client";

import { useEffect, useState } from "react";
import { startOfToday } from "date-fns";

import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/common/components/ui/dialog";
import { Button } from "@/common/components/ui/button";
import {
  DatePicker,
  FormField,
  TextareaWithCount,
} from "@/common/components/forms";
import { Alert } from "@/common/components/ui/alert";
import { parseIsoDate, toIsoDate } from "@/common/utils/DateUtils";

const MAX_NOTE_LENGTH = 500;

interface SchedulePickupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "schedule" = first time; "edit" = changing an existing pickup. */
  mode?: "schedule" | "edit";
  /** Whether the pickup being edited is already confirmed (shows a warning). */
  isConfirmed?: boolean;
  defaultDate?: string;
  defaultNote?: string;
  onSubmit: (date: string, note: string) => void;
}

/**
 * Schedule or edit a donation pickup: a date and an optional note.
 * In edit mode on a confirmed pickup, warns that changing the date re-triggers
 * confirmation.
 */
function SchedulePickupDialog({
  open,
  onOpenChange,
  mode = "schedule",
  isConfirmed = false,
  defaultDate = "",
  defaultNote = "",
  onSubmit,
}: SchedulePickupDialogProps) {
  const [date, setDate] = useState(defaultDate);
  const [note, setNote] = useState(defaultNote);

  // Reset the fields to the current pickup each time the dialog opens.
  useEffect(() => {
    if (open) {
      setDate(defaultDate);
      setNote(defaultNote);
    }
  }, [open, defaultDate, defaultNote]);

  const isValid = date.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[739px]" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>
            {mode === "edit" ? "Edit Pickup" : "Schedule Pickup"}
          </DialogTitle>
        </DialogHeader>
        <DialogBody>
          {mode === "edit" && isConfirmed && (
            <Alert variant="info">
              You&apos;ve already confirmed the selected date. Selecting a new
              date will require new confirmation.
            </Alert>
          )}

          <FormField htmlFor="pickup-date" label="Date" required>
            <DatePicker
              id="pickup-date"
              date={parseIsoDate(date)}
              onDateChange={(picked) =>
                setDate(picked ? toIsoDate(picked) : "")
              }
              disabled={{ before: startOfToday() }}
            />
          </FormField>

          <FormField htmlFor="pickup-note" label="Add a note">
            <TextareaWithCount
              id="pickup-note"
              placeholder="Add any details for this pickup."
              value={note}
              maxLength={MAX_NOTE_LENGTH}
              onChange={(event) => setNote(event.target.value)}
            />
          </FormField>
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary" />}>
            Cancel
          </DialogClose>
          <DialogClose
            render={
              <Button
                disabled={!isValid}
                onClick={() => isValid && onSubmit(date, note)}
              />
            }
          >
            Save
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { SchedulePickupDialog };
