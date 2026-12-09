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

/** " (n)" after a tab label; left off while loading so it doesn't read 0. */
function tabCount(rows: unknown[], loading: boolean) {
  return loading ? "" : ` (${rows.length})`;
}

interface AdminsTableProps {
  activeAdmins: ActiveAdminRow[];
  invitedAdmins: InvitedAdminRow[];
  /** Each tab loads separately, so one failing doesn't blank the other. */
  activeAdminsLoading?: boolean;
  activeAdminsError?: Error | null;
  invitedAdminsLoading?: boolean;
  invitedAdminsError?: Error | null;
  /** Row actions on the Active Admins tab. Each is a no-op when omitted. */
  activeAdminActions?: ActiveAdminRowActions;
  /** Row actions on the Invited tab. Each is a no-op when omitted. */
  invitedAdminActions?: InvitedAdminRowActions;
}

export function AdminsTable({
  activeAdmins,
  invitedAdmins,
  activeAdminsLoading = false,
  activeAdminsError = null,
  invitedAdminsLoading = false,
  invitedAdminsError = null,
  activeAdminActions,
  invitedAdminActions,
}: AdminsTableProps) {
  const [tab, setTab] = useState<AdminTab>("active");

  // Rendered inside each table's toolbar so the tabs share a row with search.
  const tabs = (
    <Tabs value={tab} onValueChange={(value) => setTab(value as AdminTab)}>
      <TabsList variant="line" aria-label="Admin status">
        <TabsTrigger value="active">
          Active Admins{tabCount(activeAdmins, activeAdminsLoading)}
        </TabsTrigger>
        <TabsTrigger value="invited">
          Invited{tabCount(invitedAdmins, invitedAdminsLoading)}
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
          loading={activeAdminsLoading}
          error={activeAdminsError}
          toolbarLeading={tabs}
          {...activeAdminActions}
        />
      ) : (
        <InvitedAdminsTable
          data={invitedAdmins}
          loading={invitedAdminsLoading}
          error={invitedAdminsError}
          toolbarLeading={tabs}
          {...invitedAdminActions}
        />
      )}
    </div>
  );
}
