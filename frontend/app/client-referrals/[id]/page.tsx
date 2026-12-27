"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { REFERRAL_REQUESTS } from "@/common/constants/Routes";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { isAxiosError } from "axios";
import {
  REFERRAL_DATA_KEY,
  useInventoryHolds,
  useReferralData,
  useReviewReferralItems,
} from "@/app/client-referrals/hooks";
import {
  RejectReferralDialog,
  WaitlistReferralDialog,
} from "@/app/client-referrals/components";
import type { ReferralDialogReferral } from "@/app/client-referrals/components";
import { updateReferral } from "@/app/client-referrals/api";
import {
  ReferralRequestHeader,
  RequestedItemsSection,
  ReferralDetails,
  ReviewPendingItemsDialog,
} from "@/app/client-referrals/[id]/components";
import { toReferralRequest } from "@/app/client-referrals/[id]/data/referral";
import {
  inventoryIdsOf,
  toReviewItems,
} from "@/app/client-referrals/[id]/data/reviewItems";
import { REFERRAL_STATUS } from "@/common/constants/referrals";
import { formatDate } from "@/app/client-referrals/utils";
import {
  Button,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/common/components/ui";

export default function ReferralRequestPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<"reject" | "waitlist" | "review" | null>(
    null
  );
  const { data, isPending, error, refetch } = useReferralData();
  const clients = data?.clients ?? [];
  const agents = data?.agents ?? [];
  const referral = data?.referrals.find((referral) => referral.id === id);
  const move = useMutation({
    mutationFn: updateReferral.bind(null, id),
    onSuccess: async () => {
      setDialog(null);
      await queryClient.invalidateQueries({ queryKey: REFERRAL_DATA_KEY });
    },
  });
  const request = referral
    ? toReferralRequest(referral, data?.inventory ?? [])
    : undefined;
  const review = useReviewReferralItems(id);
  const holds = useInventoryHolds(
    referral ? inventoryIdsOf(referral) : [],
    id,
    dialog === "review"
  );
  const reviewItems = referral
    ? toReviewItems(
        referral,
        data?.inventory ?? [],
        holds.data ?? {},
        data?.referrals ?? [],
        clients
      )
    : [];
  // Items can't be reviewed on a declined referral until it is reopened.
  const canReview = referral?.status !== REFERRAL_STATUS.DECLINED;

  if (!request || !referral)
    return (
      <div className="flex min-h-0 w-full flex-1 flex-col bg-background">
        <main className="mx-auto flex w-full max-w-275 flex-1 flex-col gap-4xl px-xl py-xl">
          <Tabs defaultValue="details">
            <ReferralSectionTabs />
          </Tabs>
          {!isPending && (
            <div className="flex flex-col items-start gap-md">
              <p role="alert">
                {error
                  ? "Unable to load this referral."
                  : "Referral not found."}
              </p>
              {error && (
                <button
                  type="button"
                  className="text-primary underline"
                  onClick={() => void refetch()}
                >
                  Try again
                </button>
              )}
            </div>
          )}
        </main>
        <ReferralFooter />
      </div>
    );

  const client = clients.find((client) => client.id === request.clientId);
  const dialogReferral: ReferralDialogReferral = {
    clientName: client ? `${client.first_name} ${client.last_name}` : "Client",
    referralId: request.id,
    submittedAt: formatDate(request.submittedAt),
    agents: (
      [
        { id: request.agentId, role: "primary" },
        { id: request.secondaryAgentId, role: "secondary" },
      ] as const
    ).flatMap(({ id, role }) => {
      const agent = agents.find((agent) => agent.id === id);
      return agent
        ? [
            {
              firstName: agent.first_name,
              lastName: agent.last_name,
              role,
              email: agent.email ?? "",
              phone: agent.phone_number ?? "",
            },
          ]
        : [];
    }),
  };

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col bg-background">
      <main className="mx-auto flex w-full max-w-275 flex-1 flex-col gap-4xl px-xl py-xl">
        <div className="flex flex-col gap-md">
          <ReferralRequestHeader request={request} />
          {request.isNew && (
            <div className="flex gap-sm">
              <Button
                variant="secondary"
                disabled={move.isPending}
                onClick={() => {
                  move.reset();
                  setDialog("reject");
                }}
              >
                <X aria-hidden="true" />
                Reject
              </Button>
              <Button
                disabled={move.isPending}
                onClick={() => {
                  move.reset();
                  setDialog("waitlist");
                }}
              >
                <Check aria-hidden="true" />
                Waitlist
              </Button>
            </div>
          )}
          {move.isError && (
            <p role="alert" className="text-paragraph-small text-destructive">
              Unable to update this referral. Please try again.
            </p>
          )}
        </div>
        <Tabs defaultValue="details" className="gap-4xl">
          <ReferralSectionTabs />
          <TabsContent value="details">
            <ReferralDetails
              referral={referral}
              client={client}
              agents={dialogReferral.agents}
              clientLoading={false}
              clientError={false}
              agentsLoading={false}
              agentsError={false}
            />
          </TabsContent>
          <TabsContent value="requested-items">
            <div className="flex flex-col gap-md">
              {review.isError && (
                <p
                  role="alert"
                  className="text-paragraph-small text-destructive"
                >
                  {reviewErrorMessage(review.error)}
                </p>
              )}
              <RequestedItemsSection
                items={request.items}
                isNew={request.isNew}
                onReview={
                  canReview
                    ? () => {
                        review.reset();
                        setDialog("review");
                      }
                    : undefined
                }
              />
            </div>
          </TabsContent>
        </Tabs>
      </main>
      <ReferralFooter />
      {dialog === "reject" && (
        <RejectReferralDialog
          open
          referral={dialogReferral}
          onOpenChange={(open) => {
            if (!open) setDialog(null);
          }}
          isSubmitting={move.isPending}
          onConfirm={(reason, details) => {
            move.mutate({
              target: "rejected",
              rejectionReason: reason,
              rejectionDetails: details,
            });
          }}
        />
      )}
      {dialog === "review" && (
        <ReviewPendingItemsDialog
          open
          items={reviewItems}
          isSubmitting={review.isPending}
          onOpenChange={(open) => {
            if (!open && !review.isPending) setDialog(null);
          }}
          onConfirm={(result) =>
            review.mutate(result, {
              // On failure too: some units may already have changed, so the
              // dialog's counts no longer match. The error shows on the page.
              onSettled: () => setDialog(null),
            })
          }
        />
      )}
      {dialog === "waitlist" && (
        <WaitlistReferralDialog
          open
          referral={dialogReferral}
          isPriority={request.isPriority}
          priorityReason={request.priorityDescription}
          isSubmitting={move.isPending}
          onOpenChange={(open) => {
            if (!open) setDialog(null);
          }}
          onConfirm={(isPriority) =>
            move.mutate({
              target: "waitlisted",
              isPriority,
              priorityDescription: request.priorityDescription,
            })
          }
        />
      )}
    </div>
  );
}

function reviewErrorMessage(error: Error) {
  const detail = isAxiosError(error) ? error.response?.data?.detail : null;
  return `Some item changes couldn't be saved${
    typeof detail === "string" ? `: ${detail}` : "."
  } Review the items again to see what changed.`;
}

function ReferralSectionTabs() {
  return (
    <TabsList
      aria-label="Referral request sections"
      className="max-w-full overflow-x-auto"
    >
      <TabsTrigger value="details">Details</TabsTrigger>
      <TabsTrigger value="requested-items">Requested Items</TabsTrigger>
      <TabsTrigger
        value="dropoffs"
        disabled
        className="disabled:opacity-100 aria-disabled:opacity-100"
      >
        Dropoffs
      </TabsTrigger>
    </TabsList>
  );
}

function ReferralFooter() {
  return (
    <footer className="mt-auto border-t border-border">
      <nav
        aria-label="Referral request navigation"
        className="mx-auto flex w-full max-w-275 justify-end px-xl py-2xl"
      >
        <Button
          variant="secondary"
          nativeButton={false}
          render={<Link href={REFERRAL_REQUESTS} />}
        >
          Back
        </Button>
      </nav>
    </footer>
  );
}
