"use client";

import { useMemo } from "react";

import { DataTable } from "@/common/components/data-display";
import {
  getActiveAdminColumns,
  type ActiveAdminColumnHandlers,
  type ActiveAdminRow,
} from "./ActiveAdminsTableColumns";

interface ActiveAdminsTableProps extends Partial<ActiveAdminColumnHandlers> {
  data: ActiveAdminRow[];
  loading?: boolean;
  error?: Error | null;
}

export function ActiveAdminsTable({
  data,
  loading = false,
  error = null,
  onChangeRole = () => {},
  onDelete = () => {},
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
      searchPlaceholder="Search"
      emptyStateMessage="No admins found"
      testId="active-admins-data-table"
    />
  );
}
