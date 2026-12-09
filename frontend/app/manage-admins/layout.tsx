"use client";

import { useState, type ReactNode } from "react";

import { AdminHeader } from "@/common/components/layout";
import { AdminSidebar, SidebarAppShell } from "@/common/components/ui";

/** Admin chrome for Manage Admins, matching the other admin pages. */
export default function ManageAdminsLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [search, setSearch] = useState("");

  return (
    <SidebarAppShell sidebar={<AdminSidebar activeItem="manage-admins" />}>
      <div className="flex min-h-svh flex-col">
        <AdminHeader search={search} onSearchChange={setSearch} />
        {children}
      </div>
    </SidebarAppShell>
  );
}
