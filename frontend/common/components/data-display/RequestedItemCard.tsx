import { type ComponentProps } from "react";

import { cn } from "@/common/lib/utils";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/common/components/ui/card";
import { StockItemChip } from "@/common/components/data-display";
import { ItemApprovalBadge } from "@/common/components/status-labels";

export type RequestedItem = {
  inventoryId?: string;
  quantity: number;
  furniture: string;
  stock: number;
  description?: string;
  /** Units approved, scheduled or delivered. */
  approved?: number;
  /** Units rejected. */
  rejected?: number;
};

function RequestedItemCard({
  // For callers to key or look up the item; not rendered, so keep it off the
  // DOM (React warns about unknown attributes).
  inventoryId: _inventoryId,
  quantity,
  furniture,
  stock,
  description,
  approved = 0,
  rejected = 0,
  className,
  ...props
}: RequestedItem & ComponentProps<typeof Card>) {
  return (
    <Card
      data-slot="requested-item-preview"
      className={cn("w-full min-w-0", className)}
      {...props}
    >
      <CardHeader className="gap-sm">
        <div className="flex flex-wrap items-center gap-sm">
          <CardTitle className="min-w-0 wrap-break-word">
            {quantity} {furniture}
          </CardTitle>
          {/* Once units are reviewed, their result replaces the stock level. */}
          {approved > 0 || (quantity > 0 && rejected >= quantity) ? (
            <ItemApprovalBadge
              approved={approved}
              rejected={rejected}
              total={quantity}
            />
          ) : (
            <StockItemChip stock={stock} quantity={quantity} />
          )}
        </div>
        {description && (
          <CardDescription className="wrap-break-word">
            {description}
          </CardDescription>
        )}
      </CardHeader>
    </Card>
  );
}

export { RequestedItemCard };
