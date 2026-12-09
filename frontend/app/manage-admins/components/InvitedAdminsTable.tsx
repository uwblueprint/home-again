"use client";

import { useMemo, type ReactNode } from "react";

import { DataTable } from "@/common/components/data-display";
import {
  compareInvitedAdmins,
  invitedAdminColumns,
  type InvitedAdminRow,
} from "./InvitedAdminsTableColumns";
import { NewAdminButton } from "./NewAdminButton";

interface InvitedAdminsTableProps {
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
}: InvitedAdminsTableProps) {
  const sortedData = useMemo(
    () => [...data].sort(compareInvitedAdmins),
    [data]
  );

  return (
    <DataTable
      columns={invitedAdminColumns}
      data={sortedData}
      loading={loading}
      error={error}
      searchPlaceholder="Search admin by name or email"
      toolbarLeading={toolbarLeading}
      emptyStateMessage="No invited admins found"
      toolbarActions={<NewAdminButton />}
      tableClassName="table-fixed"
      testId="invited-admins-data-table"
    />
  );
}
