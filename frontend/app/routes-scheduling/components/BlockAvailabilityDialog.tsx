"use client";

import { useEffect, useState } from "react";
import { startOfToday } from "date-fns";
import { Trash2Icon, TriangleAlertIcon } from "lucide-react";

import {
  DatePicker,
  FormField,
  TextareaWithCount,
} from "@/common/components/forms";
import {
  Alert,
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/common/components/ui";
import { parseIsoDate, toIsoDate } from "@/common/utils/DateUtils";

const MAX_REASON_LENGTH = 30;

type BlockMode = "single" | "range";

export type BlockAvailabilityValues = {
  /** ISO dates, inclusive. A single date has start = end. */
  startDate: string;
  endDate: string;
  reason: string;
};

type BlockAvailabilityDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The block being edited. Leave out to create a new one. */
  block?: { startDate: string; endDate: string; reason?: string | null };
  /**
   * Save was pressed with valid dates. The dialog stays open: close it once
   * the save succeeds, or pass `error` to show why it didn't.
   */
  onSave: (values: BlockAvailabilityValues) => void;
  /** Edit only: shows "Delete Block". */
  onDelete?: () => void;
  /**
   * Called with the dates picked so far (end = start for a single date),
   * or empty strings while they're incomplete. Use it to count `stopsToMove`.
   */
  onDatesChange?: (startDate: string, endDate: string) => void;
  /** Stops on the picked dates; when above 0, warns they'll be unscheduled. */
  stopsToMove?: number;
  /** Why the last save failed, e.g. the dates overlap another block. */
  error?: string | null;
  /** Disables Save while a save is in flight. */
  saving?: boolean;
};

const COPY = {
  create: {
    title: "Block Availability",
    description:
      "Choose dates to mark as unavailable. No stops or routes can be scheduled during this time.",
  },
  edit: {
    title: "Edit Blocked Availability",
    description:
      "Modify this blocked period. Changes will affect all selected dates.",
  },
};

/**
 * Marks a date or range as unavailable, with an optional reason. Opened from
 * the month view's "Block Availability" button (create) or by clicking a
 * blocked day (edit, with "Delete Block").
 */
export function BlockAvailabilityDialog({
  open,
  onOpenChange,
  block,
  onSave,
  onDelete,
  onDatesChange,
  stopsToMove = 0,
  error,
  saving = false,
}: BlockAvailabilityDialogProps) {
  const isEdit = Boolean(block);
  const [mode, setMode] = useState<BlockMode>("single");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");

  // Start from the block being edited (or empty) each time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setMode(block && block.startDate !== block.endDate ? "range" : "single");
    setStartDate(block?.startDate ?? "");
    setEndDate(block?.endDate ?? "");
    setReason(block?.reason ?? "");
  }, [open, block]);

  const changeStart = (picked: Date | undefined) => {
    const next = picked ? toIsoDate(picked) : "";
    setStartDate(next);
    // Keep the range valid: an end before the new start is cleared.
    if (endDate && next && endDate < next) setEndDate("");
  };

  const isValid =
    mode === "single"
      ? startDate !== ""
      : startDate !== "" && endDate !== "" && endDate >= startDate;

  const rangeStart = isValid ? startDate : "";
  const rangeEnd = isValid ? (mode === "single" ? startDate : endDate) : "";
  useEffect(() => {
    onDatesChange?.(rangeStart, rangeEnd);
  }, [onDatesChange, rangeStart, rangeEnd]);

  const save = () => {
    if (!isValid) return;
    onSave({
      startDate,
      endDate: mode === "single" ? startDate : endDate,
      reason: reason.trim(),
    });
  };

  const copy = isEdit ? COPY.edit : COPY.create;
  const start = parseIsoDate(startDate);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription className="text-foreground">
            {copy.description}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Tabs
            value={mode}
            onValueChange={(value) => setMode(value as BlockMode)}
          >
            <TabsList variant="segmented" aria-label="Block type">
              <TabsTrigger value="single">Single Date</TabsTrigger>
              <TabsTrigger value="range">Date Range</TabsTrigger>
            </TabsList>
          </Tabs>

          <FormField
            htmlFor="block-start-date"
            label={mode === "single" ? "Date" : "Start Date"}
          >
            <DatePicker
              id="block-start-date"
              date={start}
              onDateChange={changeStart}
              disabled={{ before: startOfToday() }}
            />
          </FormField>

          {mode === "range" ? (
            <FormField htmlFor="block-end-date" label="End Date">
              <DatePicker
                id="block-end-date"
                date={parseIsoDate(endDate)}
                onDateChange={(picked) =>
                  setEndDate(picked ? toIsoDate(picked) : "")
                }
                // The end can't be before the start (or today).
                disabled={{ before: start ?? startOfToday() }}
              />
            </FormField>
          ) : null}

          <FormField htmlFor="block-reason" label="Add a Reason (optional)">
            <TextareaWithCount
              id="block-reason"
              rows={1}
              placeholder="Type your message here."
              value={reason}
              maxLength={MAX_REASON_LENGTH}
              onChange={(event) => setReason(event.target.value)}
              className="min-h-9 resize-none"
              counterClassName="text-paragraph-small"
            />
          </FormField>

          {stopsToMove > 0 ? (
            <Alert
              variant="warning"
              icon={TriangleAlertIcon}
              className="border-border bg-background text-foreground"
            >
              {stopsToMove === 1
                ? "1 stop on these dates will move back to To Schedule."
                : `${stopsToMove} stops on these dates will move back to To Schedule.`}
            </Alert>
          ) : null}
          {error ? <Alert variant="destructive">{error}</Alert> : null}
        </DialogBody>
        <DialogFooter className="sm:justify-between">
          {isEdit && onDelete ? (
            <DialogClose
              render={
                <Button
                  variant="ghost"
                  className="text-(--unofficial-ghost-foreground)"
                  onClick={onDelete}
                />
              }
            >
              <Trash2Icon aria-hidden />
              Delete Block
            </DialogClose>
          ) : (
            <span aria-hidden />
          )}
          <div className="flex flex-col-reverse gap-xs sm:flex-row">
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button disabled={!isValid || saving} onClick={save}>
              Save Block
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
