"use client";

import { useMemo, useState } from "react";

import { useAdmins, useDeleteAdmin, useUpdateAdmin } from "@/common/hooks/useApi";
import type { Admin } from "@/common/types";
import {
  AdminsTable,
  ChangeRoleDialog,
  DeleteAdminDialog,
  MOCK_INVITED_ADMINS,
  NewAdminButton,
  type ActiveAdminRow,
  type AdminRole,
} from "@/app/manage-admins/components";

export default function ManageAdminsPage() {
  const { data: admins = [], isLoading, error } = useAdmins();
  const { mutateAsync: updateAdmin } = useUpdateAdmin();
  const { mutateAsync: deleteAdmin } = useDeleteAdmin();

  const [roleChangeAdmin, setRoleChangeAdmin] = useState<Admin | null>(null);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Admin | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const activeAdmins: ActiveAdminRow[] = useMemo(
    () =>
      admins.map((admin) => ({
        id: admin.id,
        name: `${admin.first_name} ${admin.last_name}`,
        role: admin.role,
        email: admin.email ?? "",
      })),
    [admins]
  );

  const targetRole: AdminRole =
    roleChangeAdmin?.role === "superadmin" ? "admin" : "superadmin";

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 max-w-6xl mx-auto px-6 py-8 w-full flex flex-col gap-md">
        <div className="flex justify-end">
          <NewAdminButton />
        </div>

        <AdminsTable
          activeAdmins={activeAdmins}
          invitedAdmins={MOCK_INVITED_ADMINS}
          loading={isLoading}
          error={error}
          onChangeRole={(row) => {
            const admin = admins.find((a) => a.id === row.id);
            if (!admin) return;
            setRoleChangeAdmin(admin);
            setRoleDialogOpen(true);
          }}
          onDelete={(row) => {
            const admin = admins.find((a) => a.id === row.id);
            if (!admin) return;
            setDeleteTarget(admin);
            setDeleteDialogOpen(true);
          }}
        />
      </main>

      <ChangeRoleDialog
        open={roleDialogOpen}
        onOpenChange={setRoleDialogOpen}
        firstName={roleChangeAdmin?.first_name ?? ""}
        lastName={roleChangeAdmin?.last_name ?? ""}
        role={targetRole}
        onConfirm={async () => {
          if (!roleChangeAdmin) return;
          await updateAdmin({
            adminId: roleChangeAdmin.id,
            data: { role: targetRole },
          });
        }}
      />

      <DeleteAdminDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        firstName={deleteTarget?.first_name ?? ""}
        lastName={deleteTarget?.last_name ?? ""}
        email={deleteTarget?.email ?? ""}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteAdmin(deleteTarget.id);
        }}
      />
    </div>
  );
}
