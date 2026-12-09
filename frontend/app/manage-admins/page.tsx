"use client";

import { useCallback, useState } from "react";

import {
  AdminsTable,
  CancelInviteDialog,
  ChangeRoleDialog,
  DeleteAdminDialog,
  DeleteExpiredInviteDialog,
  MOCK_ACTIVE_ADMINS,
  MOCK_INVITED_ADMINS,
  ResendInviteDialog,
  type ActiveAdminRow,
  type AdminRole,
  type InvitedAdminRow,
} from "@/app/manage-admins/components";

/** How long a resent invite stays open, per the "Invite resent" notice. */
const INVITE_LIFETIME_HOURS = 24;

/**
 * There's no admin API yet, so the page edits local copies of the mock rows
 * and waits briefly in place of a request, so the dialogs' saving states show.
 */
const MOCK_LATENCY_MS = 600;
const simulateRequest = () =>
  new Promise<void>((resolve) => setTimeout(resolve, MOCK_LATENCY_MS));

/** The dialogs take first and last names; the rows hold one full name. */
function splitName(name: string) {
  const [firstName = "", ...rest] = name.trim().split(/\s+/);
  return { firstName, lastName: rest.join(" ") };
}

const otherRole = (role: AdminRole): AdminRole =>
  role === "superadmin" ? "admin" : "superadmin";

/**
 * The open dialog and the row it was opened for. The row is a snapshot, so
 * the dialog keeps its text after the row changes or leaves the table.
 */
type AdminDialog =
  | { kind: "changeRole"; admin: ActiveAdminRow; role: AdminRole }
  | { kind: "deleteAdmin"; admin: ActiveAdminRow }
  | {
      kind: "resendInvite" | "cancelInvite" | "deleteExpiredInvite";
      invite: InvitedAdminRow;
    };

export default function ManageAdminsPage() {
  const [activeAdmins, setActiveAdmins] = useState(MOCK_ACTIVE_ADMINS);
  const [invitedAdmins, setInvitedAdmins] = useState(MOCK_INVITED_ADMINS);

  // Kept after closing, so the dialog's text doesn't change while it fades.
  const [dialog, setDialog] = useState<AdminDialog | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const openDialog = useCallback((next: AdminDialog) => {
    setDialog(next);
    setDialogOpen(true);
  }, []);

  const activeAdminActions = {
    onChangeRole: useCallback(
      (admin: ActiveAdminRow) =>
        openDialog({ kind: "changeRole", admin, role: otherRole(admin.role) }),
      [openDialog]
    ),
    onDelete: useCallback(
      (admin: ActiveAdminRow) => openDialog({ kind: "deleteAdmin", admin }),
      [openDialog]
    ),
  };

  const invitedAdminActions = {
    onResend: useCallback(
      (invite: InvitedAdminRow) => openDialog({ kind: "resendInvite", invite }),
      [openDialog]
    ),
    onCancel: useCallback(
      (invite: InvitedAdminRow) => openDialog({ kind: "cancelInvite", invite }),
      [openDialog]
    ),
    onDeleteExpired: useCallback(
      (invite: InvitedAdminRow) =>
        openDialog({ kind: "deleteExpiredInvite", invite }),
      [openDialog]
    ),
  };

  const changeRole = async (id: string, role: AdminRole) => {
    await simulateRequest();
    setActiveAdmins((admins) =>
      admins.map((admin) => (admin.id === id ? { ...admin, role } : admin))
    );
  };

  const deleteAdmin = async (id: string) => {
    await simulateRequest();
    setActiveAdmins((admins) => admins.filter((admin) => admin.id !== id));
  };

  const resendInvite = async (id: string) => {
    await simulateRequest();
    setInvitedAdmins((invites) =>
      invites.map((invite) =>
        invite.id === id
          ? {
              ...invite,
              status: "invite_pending",
              hoursLeft: INVITE_LIFETIME_HOURS,
            }
          : invite
      )
    );
  };

  const removeInvite = async (id: string) => {
    await simulateRequest();
    setInvitedAdmins((invites) => invites.filter((invite) => invite.id !== id));
  };

  const renderDialog = () => {
    if (!dialog) return null;
    const shared = { open: dialogOpen, onOpenChange: setDialogOpen };

    switch (dialog.kind) {
      case "changeRole": {
        const { admin, role } = dialog;
        return (
          <ChangeRoleDialog
            {...shared}
            {...splitName(admin.name)}
            role={role}
            onConfirm={() => changeRole(admin.id, role)}
          />
        );
      }
      case "deleteAdmin": {
        const { admin } = dialog;
        return (
          <DeleteAdminDialog
            {...shared}
            {...splitName(admin.name)}
            email={admin.email}
            onConfirm={() => deleteAdmin(admin.id)}
          />
        );
      }
      case "resendInvite": {
        const { invite } = dialog;
        return (
          <ResendInviteDialog
            {...shared}
            {...splitName(invite.name)}
            onConfirm={() => resendInvite(invite.id)}
          />
        );
      }
      case "cancelInvite": {
        const { invite } = dialog;
        return (
          <CancelInviteDialog
            {...shared}
            {...splitName(invite.name)}
            onConfirm={() => removeInvite(invite.id)}
          />
        );
      }
      case "deleteExpiredInvite": {
        const { invite } = dialog;
        return (
          <DeleteExpiredInviteDialog
            {...shared}
            {...splitName(invite.name)}
            onResend={() => resendInvite(invite.id)}
            onDelete={() => removeInvite(invite.id)}
          />
        );
      }
    }
  };

  return (
    <main className="flex flex-1 flex-col px-2xl py-lg">
      <AdminsTable
        activeAdmins={activeAdmins}
        invitedAdmins={invitedAdmins}
        activeAdminActions={activeAdminActions}
        invitedAdminActions={invitedAdminActions}
      />
      {renderDialog()}
    </main>
  );
}
