import { Badge } from "@/common/components/ui/badge";

// ── Donation Status Labels ────────────────────────────────────────────────────
export function ReviewedBadge() {
  return (
    <Badge className="h-auto rounded-lg text-paragraph-small font-normal border-transparent bg-lime-100 text-lime-900">
      Reviewed
    </Badge>
  );
}

export function PendingReviewBadge({
  text = "Pending Review",
}: {
  text?: string;
}) {
  return (
    <Badge className="h-auto rounded-lg text-paragraph-small font-normal border-transparent bg-amber-100 text-amber-900">
      {text}
    </Badge>
  );
}

export function PartiallyReviewedBadge() {
  return (
    <Badge className="h-auto rounded-lg text-paragraph-small font-normal border-transparent bg-sky-100 text-sky-900">
      Partially Reviewed
    </Badge>
  );
}

export function ScheduledBadge({ date }: { date?: string }) {
  return (
    <Badge className="h-auto rounded-lg text-paragraph-small font-normal border-transparent bg-teal-100 text-teal-900">
      {date ? `Scheduled ${date}` : "Scheduled"}
    </Badge>
  );
}

// ── Donation Card Approvals Label ─────────────────────────────────────────────

interface ApprovalsLabelProps {
  approved: number;
  total: number;
  minApproved?: number;
}

export function ApprovalsLabel({
  approved,
  total,
  minApproved = 1,
}: ApprovalsLabelProps) {
  const meetsThreshold = approved >= minApproved;
  return (
    <Badge
      className={
        meetsThreshold
          ? "h-auto rounded-lg text-paragraph-small font-normal border-lime-600 bg-lime-50 text-lime-900"
          : "h-auto rounded-lg text-paragraph-small font-normal border-red-600 bg-red-50 text-red-900"
      }
    >
      {approved}/{total} Approved
    </Badge>
  );
}

// ── Item Status Labels ────────────────────────────────────────────────────────

export function ApprovedBadge() {
  return (
    <Badge className="h-auto rounded-lg text-paragraph-small font-normal border-lime-600 bg-lime-50 text-lime-900">
      Approved
    </Badge>
  );
}

export function RejectedBadge() {
  return (
    <Badge className="h-auto rounded-lg text-paragraph-small font-normal border-red-600 bg-red-50 text-red-900">
      Rejected
    </Badge>
  );
}

/**
 * Review result for an item with several units: "Approved" when all are,
 * "1 of 2 Approved" when some are, "Rejected" when all are rejected.
 * Renders nothing otherwise (no unit approved, and not all rejected).
 */
export function ItemApprovalBadge({
  approved,
  rejected = 0,
  total,
}: {
  approved: number;
  rejected?: number;
  total: number;
}) {
  if (total > 0 && approved >= total) return <ApprovedBadge />;
  if (approved > 0)
    return (
      <Badge className="h-auto rounded-lg text-paragraph-small font-normal border-lime-600 bg-lime-50 text-lime-900">
        {approved} of {total} Approved
      </Badge>
    );
  if (total > 0 && rejected >= total) return <RejectedBadge />;
  return null;
}

// ── Donation Pickup Status Labels ─────────────────────────────────────────────

export function UnconfirmedBadge() {
  return (
    <Badge className="h-auto rounded-lg text-paragraph-small font-normal border-transparent bg-red-100 text-red-900">
      Unconfirmed
    </Badge>
  );
}

export function ConfirmedBadge() {
  return (
    <Badge className="h-auto rounded-lg text-paragraph-small font-normal border-transparent bg-blue-100 text-blue-900">
      Confirmed
    </Badge>
  );
}

export function PickedUpBadge() {
  return (
    <Badge className="h-auto rounded-lg text-paragraph-small font-normal border-transparent bg-purple-100 text-purple-900">
      Picked up
    </Badge>
  );
}

export function CancelledBadge() {
  return (
    <Badge className="h-auto rounded-lg text-paragraph-small font-normal border-transparent bg-neutral-100 text-neutral-900">
      Cancelled
    </Badge>
  );
}

type DonationStatusBadgeProps =
  | {
      status: "approved_fraction";
      /** Items approved, out of `total`, e.g. "2/3 Approved". */
      approved: number;
      total: number;
    }
  | {
      status: Exclude<DonationHistoryStatus, "approved_fraction">;
      /** Formatted pickup date for the "scheduled_by" badge, e.g. "Mar 26". */
      scheduledDate?: string;
    };

export function DonationStatusBadge(props: DonationStatusBadgeProps) {
  switch (props.status) {
    case "approved_fraction":
      return <ApprovalsLabel approved={props.approved} total={props.total} />;
    case "confirmed":
      return <ConfirmedBadge />;
    case "rejected":
      return <RejectedBadge />;
    case "picked_up":
      return <PickedUpBadge />;
    case "cancelled":
      return <CancelledBadge />;
    case "scheduled_by":
      return <ScheduledBadge date={props.scheduledDate} />;
    case "pending_review":
      return <PendingReviewBadge />;
    case "partially_reviewed":
      return <PartiallyReviewedBadge />;
    case "unconfirmed":
      return <UnconfirmedBadge />;
    default:
      return null;
  }
}

export type DonationHistoryStatus =
  | "unconfirmed"
  | "confirmed"
  | "approved_fraction"
  | "picked_up"
  | "cancelled"
  | "rejected"
  | "scheduled_by"
  | "pending_review"
  | "partially_reviewed";
