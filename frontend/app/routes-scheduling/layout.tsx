import type { ReactNode } from "react";

import { AdminSidebar, SidebarAppShell } from "@/common/components/ui";

/**
 * Admin chrome for Scheduling. Fixed to the viewport height so the day
 * columns and the To Schedule panel scroll on their own.
 */
export default function RoutesSchedulingLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <SidebarAppShell
      className="h-svh overflow-hidden"
      sidebar={<AdminSidebar activeItem="routes-and-scheduling" />}
    >
      {children}
    </SidebarAppShell>
  );
}
