import type { ColumnDef } from "@tanstack/react-table";

import { DataTableColumnHeader } from "@/common/components/data-display";
import { AdminBadge, SuperadminBadge } from "@/common/components/status-labels";
import { AdminActionsMenu } from "./AdminActionsMenu";
import { actionsColumnMeta, rowActionsTrigger } from "./RowActionsTrigger";
import type { AdminRole } from "./types";

export interface ActiveAdminRow {
  id: string;
  name: string;
  role: AdminRole;
  email: string;
}

export interface ActiveAdminRowActions {
  /** "Change to [the other role]" was chosen for this admin. */
  onChangeRole?: (admin: ActiveAdminRow) => void;
  /** "Delete admin" was chosen for this admin. */
  onDelete?: (admin: ActiveAdminRow) => void;
}

const noop = () => {};

export function getActiveAdminColumns({
  onChangeRole = noop,
  onDelete = noop,
}: ActiveAdminRowActions = {}): ColumnDef<ActiveAdminRow>[] {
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
      id: "actions",
      header: "",
      enableSorting: false,
      meta: actionsColumnMeta,
      cell: ({ row }) => (
        <AdminActionsMenu
          role={row.original.role}
          trigger={rowActionsTrigger(`Admin actions for ${row.original.email}`)}
          onChangeRole={() => onChangeRole(row.original)}
          onDelete={() => onDelete(row.original)}
        />
      ),
    },
  ];
}
