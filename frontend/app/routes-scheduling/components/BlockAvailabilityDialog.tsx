"use client";

import { useEffect, useState } from "react";
import { startOfToday } from "date-fns";
import { Trash2Icon } from "lucide-react";

import {
  DatePicker,
  FormField,
  TextareaWithCount,
} from "@/common/components/forms";
import {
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
  onSave: (values: BlockAvailabilityValues) => void;
  /** Edit only: shows "Delete Block". */
  onDelete?: () => void;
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
            <DialogClose render={<Button disabled={!isValid} onClick={save} />}>
              Save Block
            </DialogClose>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
