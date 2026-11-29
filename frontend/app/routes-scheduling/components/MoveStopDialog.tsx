"use client";

import { format, parseISO } from "date-fns";
import { TriangleAlertIcon } from "lucide-react";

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
} from "@/common/components/ui";

/** "Wed, Mar 25". Takes a Date or an ISO date ("yyyy-mm-dd"). */
const dayLabel = (date: Date | string) =>
  format(typeof date === "string" ? parseISO(date) : date, "EEE, MMM d");

type MoveStopDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  donorName: string;
  /** The day the stop is on now. */
  fromDate: Date | string;
  /** The day it was dropped on. */
  toDate: Date | string;
  /** The route it's assigned to on `fromDate`, e.g. 1 for "Route 1". */
  routeNumber: number;
  /** Move it (the caller clears its route). */
  onConfirm: () => void;
  /** Leave it where it was. Also called when the dialog is dismissed. */
  onCancel?: () => void;
};

/**
 * Shown when a stop that's already on a route is dragged to another day.
 * Warns that moving it removes it from that route.
 */
export function MoveStopDialog({
  open,
  onOpenChange,
  donorName,
  fromDate,
  toDate,
  routeNumber,
  onConfirm,
  onCancel,
}: MoveStopDialogProps) {
  const from = dayLabel(fromDate);
  const to = dayLabel(toDate);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel?.();
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Move {donorName} to {to}?
          </DialogTitle>
          <DialogDescription className="text-foreground">
            This stop is already assigned to a route on its current date.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Alert
            variant="warning"
            icon={TriangleAlertIcon}
            className="border-border bg-background text-foreground"
          >
            <span className="flex flex-col gap-3xs">
              <span>
                Assigned to Route {routeNumber} on {from}
              </span>
              <span className="font-normal text-muted-foreground">
                Moving it will remove it from Route {routeNumber} and erase its
                route details for {from}. You&apos;ll need to add it to a route
                on {to}.
              </span>
            </span>
          </Alert>
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Cancel
          </DialogClose>
          <Button
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            Move stop
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
