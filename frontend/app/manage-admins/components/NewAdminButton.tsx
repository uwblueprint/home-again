"use client";

import { UserPlus } from "lucide-react";

import { Button } from "@/common/components/ui/button";

/** Not wired up to anything yet. */
export function NewAdminButton() {
  return (
    <Button className="h-9 py-0" onClick={() => {}}>
      <UserPlus className="size-4" data-icon="inline-start" />
      New Admin
    </Button>
  );
}
