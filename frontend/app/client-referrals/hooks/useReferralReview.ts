"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchInventoryHolds,
  reviewReferralItems,
  type ReferralItemReview,
} from "@/app/client-referrals/api";
import { REFERRAL_DATA_KEY } from "./useReferralData";

export const INVENTORY_HOLDS_KEY = ["inventory", "holds"] as const;

/**
 * Other referrals' holds on the given inventory types. `referralId` is left
 * out, since its own approved units show as approved items instead.
 */
export function useInventoryHolds(
  inventoryIds: string[],
  referralId: string,
  enabled: boolean
) {
  return useQuery({
    queryKey: [...INVENTORY_HOLDS_KEY, referralId, inventoryIds],
    queryFn: () => fetchInventoryHolds(inventoryIds, referralId),
    enabled: enabled && inventoryIds.length > 0,
    retry: false,
  });
}

/**
 * Applies a review dialog result. Whether it succeeds or fails partway, the
 * referral data and holds are refetched, since some units may have changed.
 */
export function useReviewReferralItems(referralId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (review: ReferralItemReview) =>
      reviewReferralItems(referralId, review),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: REFERRAL_DATA_KEY }),
        queryClient.invalidateQueries({ queryKey: INVENTORY_HOLDS_KEY }),
      ]);
    },
  });
}
