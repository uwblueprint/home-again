"use client";

import { useMemo, type ReactNode } from "react";

import { DataTable } from "@/common/components/data-display";
import {
  getActiveAdminColumns,
  type ActiveAdminRow,
  type ActiveAdminRowActions,
} from "./ActiveAdminsTableColumns";

interface ActiveAdminsTableProps extends ActiveAdminRowActions {
  data: ActiveAdminRow[];
  loading?: boolean;
  error?: Error | null;
  /** Rendered on the left of the toolbar row, e.g. the admin status tabs. */
  toolbarLeading?: ReactNode;
}

export function ActiveAdminsTable({
  data,
  loading = false,
  error = null,
  toolbarLeading,
  onChangeRole,
  onDelete,
}: ActiveAdminsTableProps) {
  const columns = useMemo(
    () => getActiveAdminColumns({ onChangeRole, onDelete }),
    [onChangeRole, onDelete]
  );

  return (
    <DataTable
      columns={columns}
      data={data}
      loading={loading}
      error={error}
      searchPlaceholder="Search admin by name or email"
      toolbarLeading={toolbarLeading}
      emptyStateMessage="No admins found"
      tableClassName="table-fixed"
      testId="active-admins-data-table"
    />
  );
}
