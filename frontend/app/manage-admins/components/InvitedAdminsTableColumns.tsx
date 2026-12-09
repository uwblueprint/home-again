import type { ColumnDef } from "@tanstack/react-table";
import { Trash2 } from "lucide-react";

import { DataTableColumnHeader } from "@/common/components/data-display";
import {
  AdminBadge,
  SuperadminBadge,
  InviteExpiredBadge,
  InvitePendingBadge,
} from "@/common/components/status-labels";
import { InviteActionsMenu } from "./InviteActionsMenu";
import { actionsColumnMeta, rowActionsTrigger } from "./RowActionsTrigger";
import { Button } from "@/common/components/ui/button";
import type { AdminRole } from "./types";

export type InviteStatus = "invite_pending" | "invite_expired";

export interface InvitedAdminRow {
  id: string;
  name: string;
  role: AdminRole;
  email: string;
  status: InviteStatus;
  /** Hours remaining before the invite expires (0 or negative once expired). */
  hoursLeft: number;
}

const nameCollator = new Intl.Collator(undefined, { sensitivity: "base" });

/**
 * Default row order: soonest-to-expire first, ties broken by superadmin
 * before admin, remaining ties broken alphabetically by name.
 */
export function compareInvitedAdmins(
  a: InvitedAdminRow,
  b: InvitedAdminRow
): number {
  if (a.hoursLeft !== b.hoursLeft) return a.hoursLeft - b.hoursLeft;
  if (a.role !== b.role) return a.role === "superadmin" ? -1 : 1;
  return nameCollator.compare(a.name, b.name);
}

function expiresInText(hoursLeft: number) {
  const hours = Math.max(Math.ceil(hoursLeft), 0);
  return `${hours} hour${hours === 1 ? "" : "s"}`;
}

export interface InvitedAdminRowActions {
  /** "Resend invite" was chosen for a pending invite. */
  onResend?: (invite: InvitedAdminRow) => void;
  /** "Cancel invite" was chosen for a pending invite. */
  onCancel?: (invite: InvitedAdminRow) => void;
  /** The trash button was pressed on an expired invite. */
  onDeleteExpired?: (invite: InvitedAdminRow) => void;
}

const noop = () => {};

export function getInvitedAdminColumns({
  onResend = noop,
  onCancel = noop,
  onDeleteExpired = noop,
}: InvitedAdminRowActions = {}): ColumnDef<InvitedAdminRow>[] {
  return [
    {
      accessorKey: "name",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Admin Name" />
      ),
    },
    {
      accessorKey: "email",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Email" />
      ),
    },
    {
      accessorKey: "role",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Role" />
      ),
      meta: { cellClassName: "py-3" },
      cell: ({ getValue }) =>
        getValue<AdminRole>() === "superadmin" ? (
          <SuperadminBadge />
        ) : (
          <AdminBadge />
        ),
    },
    {
      accessorKey: "status",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Status" />
      ),
      meta: { cellClassName: "py-3" },
      cell: ({ getValue }) =>
        getValue<InviteStatus>() === "invite_expired" ? (
          <InviteExpiredBadge />
        ) : (
          <InvitePendingBadge />
        ),
    },
    {
      accessorKey: "hoursLeft",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Expires In" />
      ),
      sortDescFirst: false,
      cell: ({ getValue }) => {
        const hoursLeft = getValue<number>();
        return (
          <span className={hoursLeft <= 0 ? "text-destructive" : undefined}>
            {expiresInText(hoursLeft)}
          </span>
        );
      },
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      meta: actionsColumnMeta,
      cell: ({ row }) =>
        row.original.status === "invite_expired" ? (
          <Button
            variant="ghost"
            size="icon-lg"
            className="text-destructive hover:text-destructive"
            aria-label={`Delete invite for ${row.original.email}`}
            onClick={() => onDeleteExpired(row.original)}
          >
            <Trash2 className="size-4" />
          </Button>
        ) : (
          <InviteActionsMenu
            trigger={rowActionsTrigger(
              `Invite actions for ${row.original.email}`
            )}
            onResend={() => onResend(row.original)}
            onCancel={() => onCancel(row.original)}
          />
        ),
    },
  ];
}
