"use client";

import { useState } from "react";

import { Tabs, TabsList, TabsTrigger } from "@/common/components/ui/tabs";
import { ActiveAdminsTable } from "./ActiveAdminsTable";
import { InvitedAdminsTable } from "./InvitedAdminsTable";
import type {
  ActiveAdminRow,
  ActiveAdminRowActions,
} from "./ActiveAdminsTableColumns";
import type {
  InvitedAdminRow,
  InvitedAdminRowActions,
} from "./InvitedAdminsTableColumns";

type AdminTab = "active" | "invited";

interface AdminsTableProps {
  activeAdmins: ActiveAdminRow[];
  invitedAdmins: InvitedAdminRow[];
  loading?: boolean;
  error?: Error | null;
  /** Row actions on the Active Admins tab. Each is a no-op when omitted. */
  activeAdminActions?: ActiveAdminRowActions;
  /** Row actions on the Invited tab. Each is a no-op when omitted. */
  invitedAdminActions?: InvitedAdminRowActions;
}

export function AdminsTable({
  activeAdmins,
  invitedAdmins,
  loading = false,
  error = null,
  activeAdminActions,
  invitedAdminActions,
}: AdminsTableProps) {
  const [tab, setTab] = useState<AdminTab>("active");

  // Rendered inside each table's toolbar so the tabs share a row with search.
  const tabs = (
    <Tabs value={tab} onValueChange={(value) => setTab(value as AdminTab)}>
      <TabsList variant="line" aria-label="Admin status">
        <TabsTrigger value="active">
          Active Admins ({activeAdmins.length})
        </TabsTrigger>
        <TabsTrigger value="invited">
          Invited ({invitedAdmins.length})
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );

  return (
    <div className="flex flex-col gap-xl">
      <h2 className="text-heading-2 font-semibold text-foreground">
        Manage Admins
      </h2>

      {tab === "active" ? (
        <ActiveAdminsTable
          data={activeAdmins}
          loading={loading}
          error={error}
          toolbarLeading={tabs}
          {...activeAdminActions}
        />
      ) : (
        <InvitedAdminsTable
          data={invitedAdmins}
          loading={loading}
          error={error}
          toolbarLeading={tabs}
          {...invitedAdminActions}
        />
      )}
    </div>
  );
}
