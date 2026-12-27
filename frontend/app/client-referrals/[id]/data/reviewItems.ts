import { REFERRAL_ITEM_STATUS } from "@/common/constants/referrals";
import type {
  Client,
  InventoryHoldSummary,
  InventoryRecord,
  Referral,
} from "@/common/types";
import type {
  HeldByReferral,
  ReviewItem,
} from "@/app/client-referrals/[id]/components";

/** Inventory ids the referral's units point at, without duplicates. */
export function inventoryIdsOf(referral: Referral): string[] {
  return [
    ...new Set(
      (referral.items ?? []).flatMap((item) =>
        item.inventory_id ? [item.inventory_id] : []
      )
    ),
  ];
}

/**
 * The referral's units grouped into one `ReviewItem` per item type, for the
 * review dialog. Only pending and approved units are included; others can't
 * change there.
 *
 * `holds` should come from `/inventory/holds` with this referral excluded.
 */
export function toReviewItems(
  referral: Referral,
  inventory: InventoryRecord[],
  holds: Record<string, InventoryHoldSummary>,
  referrals: Referral[],
  clients: Client[]
): ReviewItem[] {
  const inventoryById = new Map(inventory.map((record) => [record.id, record]));
  const grouped = new Map<string, ReviewItem>();

  for (const unit of referral.items ?? []) {
    const isPending = unit.status === REFERRAL_ITEM_STATUS.PENDING_REVIEW;
    const isApproved = unit.status === REFERRAL_ITEM_STATUS.APPROVED;
    if (!isPending && !isApproved) continue;

    const key = unit.inventory_id ?? `${unit.name}|${unit.size ?? ""}`;
    let item = grouped.get(key);
    if (!item) {
      const record = unit.inventory_id
        ? inventoryById.get(unit.inventory_id)
        : undefined;
      item = {
        id: key,
        name: [unit.name, unit.size].filter(Boolean).join(" / "),
        pendingUnitIds: [],
        approvedUnitIds: [],
        // Untracked types (no inventory row) aren't stock-checked by the
        // backend; filled in below so every unit can be approved.
        stock: record?.available ?? Number.NaN,
        heldBy: unit.inventory_id
          ? toHeldBy(holds[unit.inventory_id], referrals, clients)
          : [],
      };
      grouped.set(key, item);
    }
    (isPending ? item.pendingUnitIds : item.approvedUnitIds).push(unit.id);
  }

  return [...grouped.values()].map((item) =>
    Number.isNaN(item.stock)
      ? { ...item, stock: item.pendingUnitIds.length }
      : item
  );
}

function toHeldBy(
  summary: InventoryHoldSummary | undefined,
  referrals: Referral[],
  clients: Client[]
): HeldByReferral[] {
  return (summary?.holds ?? []).map(({ referral_id, units }) => {
    const clientId = referrals.find((r) => r.id === referral_id)?.client_id;
    const client = clients.find((c) => c.id === clientId);
    return {
      referralId: referral_id,
      clientName: client
        ? `${client.first_name} ${client.last_name}`
        : "Unknown client",
      units,
    };
  });
}
