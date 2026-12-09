"use client";

import type { ReactNode } from "react";

import { DataTable } from "@/common/components/data-display";
import {
  activeAdminColumns,
  type ActiveAdminRow,
} from "./ActiveAdminsTableColumns";

interface ActiveAdminsTableProps {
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
}: ActiveAdminsTableProps) {
  return (
    <DataTable
      columns={activeAdminColumns}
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
