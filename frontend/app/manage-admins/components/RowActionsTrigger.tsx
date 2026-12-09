import { EllipsisVertical } from "lucide-react";

import { Button } from "@/common/components/ui/button";

/**
 * The ⋮ trigger for the admin row menus. 36px (`icon-lg`) to match the
 * expired-invite trash button, so every row in both tables is the same height.
 */
export function rowActionsTrigger(label: string) {
  return (
    <Button type="button" variant="ghost" size="icon-lg" aria-label={label}>
      <EllipsisVertical aria-hidden="true" />
    </Button>
  );
}

/**
 * Column meta for the actions column: 40px wide, with the 36px button flush
 * right. `px-0!` needs the important modifier because `cn()` doesn't know the
 * `px-xs` spacing token DataTable puts on every cell, so a plain `px-0` can't
 * replace it, and the button would overflow the column.
 */
export const actionsColumnMeta = {
  headerClassName: "w-10",
  cellClassName: "px-0! py-0 text-right",
};
