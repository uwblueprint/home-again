"use client";

import { useCallback, useMemo, useState } from "react";

import {
  AdminsTable,
  CancelInviteDialog,
  ChangeRoleDialog,
  DeleteAdminDialog,
  DeleteExpiredInviteDialog,
  MOCK_INVITED_ADMINS,
  ResendInviteDialog,
  type ActiveAdminRow,
  type AdminRole,
  type InvitedAdminRow,
} from "@/app/manage-admins/components";
import { useAdmins, useDeleteAdmin } from "@/common/hooks/useApi";
import type { Admin } from "@/common/types";

/**
 * The backend has no admin roles yet, so every admin from the API shows with
 * this role, and a role change only lasts until the page reloads.
 */
const DEFAULT_ROLE: AdminRole = "admin";

/** How long a resent invite stays open, per the "Invite resent" notice. */
const INVITE_LIFETIME_HOURS = 24;

/**
 * Role changes and invites have no API yet, so they edit local state and
 * wait briefly in place of a request, so the dialogs' saving states show.
 */
const MOCK_LATENCY_MS = 600;
const simulateRequest = () =>
  new Promise<void>((resolve) => setTimeout(resolve, MOCK_LATENCY_MS));

/** Invite rows hold one full name; the dialogs take first and last names. */
function splitName(name: string) {
  const [firstName = "", ...rest] = name.trim().split(/\s+/);
  return { firstName, lastName: rest.join(" ") };
}

const otherRole = (role: AdminRole): AdminRole =>
  role === "superadmin" ? "admin" : "superadmin";

function toActiveAdminRow(admin: Admin, role: AdminRole): ActiveAdminRow {
  return {
    id: admin.id,
    name: `${admin.first_name} ${admin.last_name}`,
    role,
    email: admin.email ?? "",
  };
}

/** Who a dialog is about, copied when it opens. */
type DialogTarget = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
};

/**
 * The open dialog and a snapshot of its target, so the dialog keeps its text
 * after the row changes or leaves the table.
 */
type AdminDialog =
  | { kind: "changeRole"; target: DialogTarget; role: AdminRole }
  | { kind: "deleteAdmin"; target: DialogTarget }
  | {
      kind: "resendInvite" | "cancelInvite" | "deleteExpiredInvite";
      target: DialogTarget;
    };

function inviteTarget(invite: InvitedAdminRow): DialogTarget {
  return { id: invite.id, email: invite.email, ...splitName(invite.name) };
}

export default function ManageAdminsPage() {
  const { data: admins, isLoading, error } = useAdmins();
  const deleteAdmin = useDeleteAdmin();

  const [roleOverrides, setRoleOverrides] = useState<Record<string, AdminRole>>(
    {}
  );
  const [invitedAdmins, setInvitedAdmins] = useState(MOCK_INVITED_ADMINS);

  // Memoized: a new array would reset the table to page 1.
  const activeAdmins = useMemo(
    () =>
      (admins ?? []).map((admin) =>
        toActiveAdminRow(admin, roleOverrides[admin.id] ?? DEFAULT_ROLE)
      ),
    [admins, roleOverrides]
  );
  const adminsById = useMemo(
    () => new Map((admins ?? []).map((admin) => [admin.id, admin])),
    [admins]
  );

  // Kept after closing, so the dialog's text doesn't change while it fades.
  const [dialog, setDialog] = useState<AdminDialog | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const openDialog = useCallback((next: AdminDialog) => {
    setDialog(next);
    setDialogOpen(true);
  }, []);

  const adminTarget = useCallback(
    (row: ActiveAdminRow): DialogTarget => {
      const admin = adminsById.get(row.id);
      return {
        id: row.id,
        email: row.email,
        ...(admin
          ? { firstName: admin.first_name, lastName: admin.last_name }
          : splitName(row.name)),
      };
    },
    [adminsById]
  );

  const activeAdminActions = {
    onChangeRole: useCallback(
      (row: ActiveAdminRow) =>
        openDialog({
          kind: "changeRole",
          target: adminTarget(row),
          role: otherRole(row.role),
        }),
      [openDialog, adminTarget]
    ),
    onDelete: useCallback(
      (row: ActiveAdminRow) =>
        openDialog({ kind: "deleteAdmin", target: adminTarget(row) }),
      [openDialog, adminTarget]
    ),
  };

  const invitedAdminActions = {
    onResend: useCallback(
      (invite: InvitedAdminRow) =>
        openDialog({ kind: "resendInvite", target: inviteTarget(invite) }),
      [openDialog]
    ),
    onCancel: useCallback(
      (invite: InvitedAdminRow) =>
        openDialog({ kind: "cancelInvite", target: inviteTarget(invite) }),
      [openDialog]
    ),
    onDeleteExpired: useCallback(
      (invite: InvitedAdminRow) =>
        openDialog({
          kind: "deleteExpiredInvite",
          target: inviteTarget(invite),
        }),
      [openDialog]
    ),
  };

  const changeRole = async (id: string, role: AdminRole) => {
    await simulateRequest();
    setRoleOverrides((overrides) => ({ ...overrides, [id]: role }));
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
    const { id, firstName, lastName, email } = dialog.target;
    const shared = {
      open: dialogOpen,
      onOpenChange: setDialogOpen,
      firstName,
      lastName,
    };

    switch (dialog.kind) {
      case "changeRole": {
        const { role } = dialog;
        return (
          <ChangeRoleDialog
            {...shared}
            role={role}
            onConfirm={() => changeRole(id, role)}
          />
        );
      }
      case "deleteAdmin":
        return (
          <DeleteAdminDialog
            {...shared}
            email={email}
            onConfirm={async () => {
              await deleteAdmin.mutateAsync(id);
            }}
          />
        );
      case "resendInvite":
        return (
          <ResendInviteDialog {...shared} onConfirm={() => resendInvite(id)} />
        );
      case "cancelInvite":
        return (
          <CancelInviteDialog {...shared} onConfirm={() => removeInvite(id)} />
        );
      case "deleteExpiredInvite":
        return (
          <DeleteExpiredInviteDialog
            {...shared}
            onResend={() => resendInvite(id)}
            onDelete={() => removeInvite(id)}
          />
        );
    }
  };

  return (
    <main className="flex flex-1 flex-col px-2xl py-lg">
      <AdminsTable
        activeAdmins={activeAdmins}
        activeAdminsLoading={isLoading}
        activeAdminsError={error}
        invitedAdmins={invitedAdmins}
        activeAdminActions={activeAdminActions}
        invitedAdminActions={invitedAdminActions}
      />
      {renderDialog()}
    </main>
  );
}
