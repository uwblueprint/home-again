import apiClient from "@/common/lib/apiClient";
import type {
  AgentRecord,
  Client,
  InventoryHoldSummary,
  InventoryRecord,
  Referral,
  ReferralItem,
  UpdateReferralInput,
  UpdateClientInput,
} from "@/common/types";
import { API_STATUS } from "./constants";
import type { MoveTarget } from "./types";
import type { ReferralRejectionReason } from "@/common/constants/referrals";

type ReferralUpdate = {
  target: MoveTarget;
  isPriority?: boolean;
  priorityDescription?: string;
  rejectionReason?: ReferralRejectionReason;
  rejectionDetails?: string;
};

export async function fetchReferralData() {
  // Referrals store client and agent IDs, so load the related records together.
  const [
    referralsResponse,
    clientsResponse,
    agentsResponse,
    inventoryResponse,
  ] = await Promise.all([
    apiClient.get<Referral[]>("/referrals"),
    apiClient.get<Client[]>("/clients"),
    apiClient.get<AgentRecord[]>("/agents"),
    apiClient.get<InventoryRecord[]>("/inventory"),
  ]);

  return {
    referrals: referralsResponse.data,
    clients: clientsResponse.data,
    agents: agentsResponse.data,
    inventory: inventoryResponse.data,
  };
}

export async function updateReferral(
  id: string,
  update: ReferralUpdate
): Promise<Referral> {
  const payload: UpdateReferralInput = {
    status: API_STATUS[update.target],
    ...(update.isPriority === undefined
      ? {}
      : { is_priority: update.isPriority }),
    ...(update.priorityDescription === undefined
      ? {}
      : { priority_description: update.priorityDescription }),
    ...(update.target === "rejected"
      ? {
          rejection_reason: update.rejectionReason,
          rejection_details: update.rejectionDetails ?? null,
        }
      : {}),
  };

  const response = await apiClient.put<Referral>(`/referrals/${id}`, payload);
  return response.data;
}

export async function updateClientDetails(
  id: string,
  payload: UpdateClientInput
): Promise<Client> {
  const response = await apiClient.put<Client>(
    `/clients/${encodeURIComponent(id)}`,
    payload
  );
  return response.data;
}

export async function updateDeliveryDetails(
  id: string,
  payload: UpdateReferralInput
): Promise<Referral> {
  const response = await apiClient.put<Referral>(
    `/referrals/${encodeURIComponent(id)}`,
    payload
  );
  return response.data;
}

/**
 * Held units per inventory type, with the referrals holding them.
 * `excludeReferralId` leaves one referral out, e.g. the one being reviewed.
 */
export async function fetchInventoryHolds(
  inventoryIds: string[],
  excludeReferralId?: string
): Promise<Record<string, InventoryHoldSummary>> {
  // FastAPI reads a list as repeated keys (?inventory_ids=a&inventory_ids=b),
  // not axios's default `inventory_ids[]=`.
  const params = new URLSearchParams();
  for (const id of inventoryIds) params.append("inventory_ids", id);
  if (excludeReferralId)
    params.append("exclude_referral_id", excludeReferralId);

  const response = await apiClient.get<Record<string, InventoryHoldSummary>>(
    "/inventory/holds",
    { params }
  );
  return response.data;
}

export type ReferralItemReview = {
  approve: string[];
  reject: string[];
  unapprove: string[];
};

/**
 * Applies a review, one request per unit. Rejects and unapproves go first so
 * the stock they free is available to the approvals. Stops at the first
 * failure; earlier requests stay applied.
 */
export async function reviewReferralItems(
  referralId: string,
  review: ReferralItemReview
): Promise<void> {
  const base = `/referrals/${encodeURIComponent(referralId)}/items`;
  const steps: [string, string][] = [
    ...review.reject.map((id): [string, string] => [id, "reject"]),
    ...review.unapprove.map((id): [string, string] => [id, "unapprove"]),
    ...review.approve.map((id): [string, string] => [id, "approve"]),
  ];

  for (const [itemId, action] of steps) {
    await apiClient.post<ReferralItem>(
      `${base}/${encodeURIComponent(itemId)}/${action}`,
      action === "reject" ? {} : undefined
    );
  }
}
