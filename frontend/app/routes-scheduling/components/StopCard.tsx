import type { ComponentProps, ReactNode } from "react";
import { DotIcon, MinusIcon, PlusIcon } from "lucide-react";

import { Badge, Button } from "@/common/components/ui";
import { cn } from "@/common/lib/utils";

export type StopType = "pickup" | "dropoff";

export type StopItem = {
  name: string;
  quantity: number;
};

/** What a Stop Card shows. A scheduled stop from the API fits this shape. */
export type StopCardStop = {
  id: string;
  donorName: string;
  requestId: string;
  type: StopType;
  items: StopItem[];
};

export const STOP_TYPE_LABEL: Record<StopType, string> = {
  pickup: "Pickup",
  dropoff: "Dropoff",
};

type StopCardProps = Omit<ComponentProps<"div">, "children"> & {
  stop: StopCardStop;
  /**
   * - `card`: the draggable card in the day columns and To Schedule panel
   * - `row`: items on one line with an Add / Unadd button (Add Stops dialog)
   * - `stacked`: items on separate lines with an Add / Unadd button
   *   (Add Stops side panel)
   */
  variant?: "card" | "row" | "stacked";
  /**
   * Lifted look (shadow) for the copy that follows the pointer in the drag
   * overlay. Don't pass it to the card left in place: dim that one yourself,
   * e.g. `className={cn(isDragging && "opacity-40")}`.
   */
  isDragging?: boolean;
  /**
   * `card` only: a plum line under the items with a plum border, e.g.
   * "Moved from Mon • needs a route".
   */
  note?: ReactNode;
  /** `row` and `stacked` only: whether the stop is picked to be added. */
  selected?: boolean;
  /** `row` and `stacked` only: toggles Add / Unadd. */
  onSelectedChange?: (selected: boolean) => void;
};

/** "(2) Bed Frame" tags for the card and stacked variants. */
function ItemTags({
  items,
  stacked = false,
}: {
  items: StopItem[];
  stacked?: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <ul
      aria-label="Items"
      className={cn(
        "flex min-w-0 gap-1.5",
        stacked ? "flex-col items-start" : "flex-wrap items-center"
      )}
    >
      {items.map((item, index) => (
        // A stop can list the same item name twice, so the name alone isn't unique.
        <li key={`${item.name}-${index}`} className="min-w-0 max-w-full">
          <Badge
            variant="secondary"
            className="max-w-full px-1.5 font-semibold"
          >
            <span className="truncate">
              ({item.quantity}) {item.name}
            </span>
          </Badge>
        </li>
      ))}
    </ul>
  );
}

/** "2 bed frame, 2 mattress, 3 tables" for the one-line row variant. */
function itemSummary(items: StopItem[]): string {
  return items
    .map((item) => `${item.quantity} ${item.name.toLowerCase()}`)
    .join(", ");
}

function Meta({ stop, withItems }: { stop: StopCardStop; withItems: boolean }) {
  return (
    <p className="flex min-w-0 items-center text-paragraph-mini text-muted-foreground">
      <span className="shrink-0">{stop.requestId}</span>
      <DotIcon aria-hidden className="size-4 shrink-0" />
      <span className="shrink-0">{STOP_TYPE_LABEL[stop.type]}</span>
      {withItems && stop.items.length > 0 ? (
        <>
          <DotIcon aria-hidden className="size-4 shrink-0" />
          <span className="truncate">{itemSummary(stop.items)}</span>
        </>
      ) : null}
    </p>
  );
}

/**
 * One pickup or dropoff: donor name, "REQUEST ID • Dropoff" and item tags.
 * Used in the day columns, the To Schedule panel and Add Stops. Pass `ref`
 * and the drag-and-drop library's attributes and listeners to make the card
 * draggable.
 */
export function StopCard({
  stop,
  variant = "card",
  isDragging = false,
  note,
  selected = false,
  onSelectedChange,
  className,
  ...props
}: StopCardProps) {
  const selectable = variant !== "card";

  return (
    <div
      data-slot="stop-card"
      data-variant={variant}
      data-dragging={isDragging || undefined}
      className={cn(
        "flex w-full min-w-0 rounded-xl border border-(--unofficial-border-3) bg-background px-xl py-sm text-left transition-shadow",
        variant === "card" ? "flex-col gap-sm" : "items-center gap-md",
        isDragging && "cursor-grabbing shadow-[var(--shadow-lg)]",
        note && variant === "card" && "border-primary",
        className
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-sm">
        <p className="truncate text-paragraph-small font-medium text-foreground">
          {stop.donorName}
        </p>
        <Meta stop={stop} withItems={variant === "row"} />
        {variant === "stacked" ? <ItemTags items={stop.items} stacked /> : null}
      </div>

      {variant === "card" ? <ItemTags items={stop.items} /> : null}
      {note && variant === "card" ? (
        <p className="text-paragraph-mini text-primary">{note}</p>
      ) : null}

      {selectable ? (
        <Button
          type="button"
          size="xs"
          variant={selected ? "default" : "outline"}
          aria-pressed={selected}
          aria-label={`${selected ? "Unadd" : "Add"} ${stop.donorName}`}
          onClick={() => onSelectedChange?.(!selected)}
          className={cn(
            "shrink-0",
            selected &&
              "bg-(--unofficial-primary-hover) hover:bg-(--unofficial-primary-hover)/90"
          )}
        >
          {selected ? <MinusIcon aria-hidden /> : <PlusIcon aria-hidden />}
          {selected ? "Unadd" : "Add"}
        </Button>
      ) : null}
    </div>
  );
}
