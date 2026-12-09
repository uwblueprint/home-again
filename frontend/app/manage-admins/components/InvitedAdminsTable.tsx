"use client";

import { useMemo, type ReactNode } from "react";

import { DataTable } from "@/common/components/data-display";
import {
  compareInvitedAdmins,
  getInvitedAdminColumns,
  type InvitedAdminRow,
  type InvitedAdminRowActions,
} from "./InvitedAdminsTableColumns";

interface InvitedAdminsTableProps extends InvitedAdminRowActions {
  data: InvitedAdminRow[];
  loading?: boolean;
  error?: Error | null;
  /** Rendered on the left of the toolbar row, e.g. the admin status tabs. */
  toolbarLeading?: ReactNode;
}

export function InvitedAdminsTable({
  data,
  loading = false,
  error = null,
  toolbarLeading,
  onResend,
  onCancel,
  onDeleteExpired,
}: InvitedAdminsTableProps) {
  const sortedData = useMemo(
    () => [...data].sort(compareInvitedAdmins),
    [data]
  );
  const columns = useMemo(
    () => getInvitedAdminColumns({ onResend, onCancel, onDeleteExpired }),
    [onResend, onCancel, onDeleteExpired]
  );

  return (
    <DataTable
      columns={columns}
      data={sortedData}
      loading={loading}
      error={error}
      searchPlaceholder="Search admin by name or email"
      toolbarLeading={toolbarLeading}
      emptyStateMessage="No invited admins found"
      tableClassName="table-fixed"
      testId="invited-admins-data-table"
    />
  );
}
