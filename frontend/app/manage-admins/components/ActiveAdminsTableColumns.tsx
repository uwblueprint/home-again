import type { ColumnDef } from "@tanstack/react-table";

import { AdminBadge, SuperadminBadge } from "@/common/components/status-labels";
import { AdminActionsMenu } from "./AdminActionsMenu";
import type { AdminRole } from "./types";

export interface ActiveAdminRow {
  id: string;
  name: string;
  role: AdminRole;
  email: string;
}

export interface ActiveAdminColumnHandlers {
  /** Fired when "Change to [the other role]" is chosen for a row. */
  onChangeRole: (admin: ActiveAdminRow) => void;
  /** Fired when "Delete admin" is chosen for a row. */
  onDelete: (admin: ActiveAdminRow) => void;
}

export function getActiveAdminColumns({
  onChangeRole,
  onDelete,
}: ActiveAdminColumnHandlers): ColumnDef<ActiveAdminRow>[] {
  return [
    {
      accessorKey: "name",
      header: "Admin Name",
      enableSorting: false,
    },
    {
      accessorKey: "role",
      header: "Role",
      enableSorting: false,
      cell: ({ getValue }) =>
        getValue<AdminRole>() === "superadmin" ? (
          <SuperadminBadge />
        ) : (
          <AdminBadge />
        ),
    },
    {
      accessorKey: "email",
      header: "Email",
      enableSorting: false,
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <AdminActionsMenu
          role={row.original.role}
          triggerLabel={`Admin actions for ${row.original.email}`}
          onChangeRole={() => onChangeRole(row.original)}
          onDelete={() => onDelete(row.original)}
        />
      ),
    },
  ];
}
