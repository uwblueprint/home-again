/**
 * API Query Hooks
 *
 * Custom hooks wrapping TanStack Query for data fetching.
 * Each hook manages caching, refetching, and error handling.
 *
 * Pattern:
 * - useQuery for GET requests (derived server state)
 * - useMutation for POST/PUT/DELETE (state updates)
 * - Automatic cache invalidation after mutations
 *
 * @see https://tanstack.com/query/latest
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/common/lib/apiClient";
import type {
  Admin,
  AgencyRecord,
  AgentRecord,
  Client,
  CreateAgencyInput,
  CreateAgentInput,
  CreateClientInput,
  CreateDonorInput,
  CreateReferralInput,
  DonationDetail,
  Donor,
  DonorListItem,
  Furniture,
  Referral,
  UpdateAdminInput,
  UpdateAgencyInput,
  UpdateClientInput,
  UpdateDonorInput,
} from "@/common/types";

/**
 * Fetch all admins
 */
export function useAdmins() {
  return useQuery({
    queryKey: ["admins"],
    queryFn: async () => {
      const response = await apiClient.get<Admin[]>("/admins");
      return response.data;
    },
    staleTime: 1000 * 60 * 5,
    refetchOnMount: "always",
  });
}

/**
 * Update an admin, e.g. to change their role.
 *
 * Takes the admin ID per-call (rather than binding one hook per row), since
 * it's used from a table of many admins. Invalidates the admins query cache
 * after success.
 */
export function useUpdateAdmin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      adminId,
      data,
    }: {
      adminId: string;
      data: UpdateAdminInput;
    }) => {
      const response = await apiClient.put<Admin>(`/admins/${adminId}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admins"] });
    },
  });
}

/**
 * Delete an admin by ID
 *
 * Invalidates the admins query cache after success.
 */
export function useDeleteAdmin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (adminId: string) => {
      await apiClient.delete(`/admins/${adminId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admins"] });
    },
  });
}

/**
 * Fetch all agencies
 *
 * Uses automatic caching and stale-time management.
 * Cache is invalidated after any agency mutation.
 */
export function useAgencies() {
  return useQuery({
    queryKey: ["agencies"],
    queryFn: async () => {
      const response = await apiClient.get<AgencyRecord[]>("/agencies");
      return response.data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnMount: "always", // refetch when navigating to the page so list is up to date
  });
}

/**
 * Fetch a single agency by ID
 */
export function useAgency(agencyId?: string) {
  return useQuery({
    queryKey: ["agency", agencyId],
    queryFn: async () => {
      if (!agencyId) {
        throw new Error("Agency ID is required");
      }
      const response = await apiClient.get<AgencyRecord>(
        `/agencies/${agencyId}`
      );
      return response.data;
    },
    enabled: Boolean(agencyId),
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Fetch all donors
 */
export function useDonors() {
  return useQuery({
    queryKey: ["donors"],
    queryFn: async () => {
      const response = await apiClient.get<DonorListItem[]>("/donors");
      return response.data;
    },
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Fetch a single donor by ID
 */
export function useDonor(donorId?: string | null) {
  return useQuery({
    queryKey: ["donor", donorId],
    queryFn: async () => {
      if (!donorId) throw new Error("Donor ID is required");
      const response = await apiClient.get<Donor>(`/donors/${donorId}`);
      return response.data;
    },
    enabled: Boolean(donorId),
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Update a donor's contact details
 *
 * Caches the saved donor before resolving, so its view shows the new values
 * as soon as the save completes.
 */
export function useUpdateDonor(donorId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateDonorInput) => {
      const response = await apiClient.put<Donor>(
        `/donors/${donorId}`,
        payload
      );
      return response.data;
    },
    onSuccess: (donor) => {
      queryClient.setQueryData(["donor", donorId], donor);
      queryClient.invalidateQueries({ queryKey: ["donors"] });
    },
  });
}

/**
 * Fetch a donor's donations, newest first, each with its items and review
 * status
 */
export function useDonorDonations(donorId?: string | null) {
  return useQuery({
    queryKey: ["donor", donorId, "donations"],
    queryFn: async () => {
      if (!donorId) throw new Error("Donor ID is required");
      const response = await apiClient.get<DonationDetail[]>(
        `/donors/${donorId}/donations`
      );
      return response.data;
    },
    enabled: Boolean(donorId),
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Fetch a donation with its donor, items and pickup, for the review screen
 */
export function useDonationDetail(donationId?: string | null) {
  return useQuery({
    queryKey: ["donation", donationId, "detail"],
    queryFn: async () => {
      if (!donationId) throw new Error("Donation ID is required");
      const response = await apiClient.get<DonationDetail>(
        `/donations/${donationId}/detail`
      );
      return response.data;
    },
    enabled: Boolean(donationId),
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Create a donor, or get the existing one with the same email. Public: the
 * donate form calls it before login, so it returns only the donor's id.
 *
 * Automatically invalidates the donors query cache after success.
 */
export function useCreateDonor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateDonorInput) => {
      const response = await apiClient.post<Pick<Donor, "id">>(
        "/donors",
        payload
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["donors"] });
    },
  });
}

/**
 * Create a new agency
 *
 * Automatically invalidates the agencies query cache after success.
 */
export function useCreateAgency() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (agency: CreateAgencyInput) => {
      const response = await apiClient.post<AgencyRecord>("/agencies", agency);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agencies"] });
    },
  });
}

export function useCreateAgent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (agent: CreateAgentInput) => {
      const response = await apiClient.post<AgentRecord>("/agents", agent);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["agency", variables.agency_id],
      });
      queryClient.invalidateQueries({ queryKey: ["agencies"] });
    },
  });
}

/**
 * Delete an agency by ID
 *
 * Invalidates agencies cache and agency detail cache on success.
 */
export function useDeleteAgency() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (agencyId: string) => {
      await apiClient.delete(`/agencies/${agencyId}`);
    },
    onSuccess: (_, agencyId) => {
      queryClient.invalidateQueries({ queryKey: ["agencies"] });
      queryClient.invalidateQueries({ queryKey: ["agency", agencyId] });
    },
  });
}

/**
 * Fetch all clients
 */
export function useClients() {
  return useQuery({
    queryKey: ["clients"],
    queryFn: async () => {
      const response = await apiClient.get<Client[]>("/clients");
      return response.data;
    },
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Fetch furniture items
 */
export function useFurniture() {
  return useQuery({
    queryKey: ["furniture"],
    queryFn: async () => {
      const response = await apiClient.get<Furniture[]>("/furniture");
      return response.data;
    },
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Update an agency by ID
 *
 * Automatically invalidates the agency and agencies query cache after success.
 */
export function useUpdateAgency(agencyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UpdateAgencyInput) => {
      const response = await apiClient.put<AgencyRecord>(
        `/agencies/${agencyId}`,
        data
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agency", agencyId] });
      queryClient.invalidateQueries({ queryKey: ["agencies"] });
    },
  });
}

/**
 * Delete an agency by ID
 *
 * Automatically invalidates the agencies query cache after success.
 */

/**
 * Fetch referrals
 */
export function useReferrals() {
  return useQuery({
    queryKey: ["referrals"],
    queryFn: async () => {
      const response = await apiClient.get<Referral[]>("/referrals");
      return response.data;
    },
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Fetch a single client's referrals, newest first
 *
 * Only runs once a client ID is provided.
 */
export function useClientReferrals(clientId: string | null | undefined) {
  return useQuery({
    queryKey: ["referrals", { clientId }],
    queryFn: async () => {
      if (!clientId) {
        throw new Error("Client ID is required");
      }
      const response = await apiClient.get<Referral[]>("/referrals", {
        params: { client_id: clientId },
      });
      return response.data;
    },
    enabled: Boolean(clientId),
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Fetch all agents
 */
export function useAgents() {
  return useQuery({
    queryKey: ["agents"],
    queryFn: async () => {
      const response = await apiClient.get<AgentRecord[]>("/agents");
      return response.data;
    },
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Create a new client
 *
 * Automatically invalidates the clients query cache after success.
 */
export function useCreateClient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateClientInput) => {
      const response = await apiClient.post<Client>("/clients", payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
  });
}

/**
 * Update an existing client by ID
 *
 * Automatically invalidates the clients query cache after success.
 */
export function useUpdateClient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      clientId,
      data,
    }: {
      clientId: string;
      data: UpdateClientInput;
    }) => {
      const response = await apiClient.put<Client>(
        `/clients/${clientId}`,
        data
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
  });
}

/**
 * Create a new referral
 *
 * Automatically invalidates the referrals query cache after success.
 */
export function useCreateReferral() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateReferralInput) => {
      const response = await apiClient.post<Referral>("/referrals", payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["referrals"] });
    },
  });
}
