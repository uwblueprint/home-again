import { http, HttpResponse } from "msw";
import { referrals } from "../fixtures/referrals";

const BASE = process.env.NEXT_PUBLIC_API_URL;

export const referralsHandlers = [
  http.get(`${BASE}/referrals`, () => {
    return HttpResponse.json(referrals);
  }),

  http.get(`${BASE}/referrals/:id`, ({ params }) => {
    const referral = referrals.find((r) => r.id === params.id);
    if (referral) {
      return HttpResponse.json(referral);
    }
    return HttpResponse.json({
      ...referrals[0],
      id: params.id,
    });
  }),

  http.post(`${BASE}/referrals`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({
      ...referrals[0],
      ...body,
      id: "referral-mock-new",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }),

  http.put(`${BASE}/referrals/:id`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const existing = referrals.find((r) => r.id === params.id) ?? referrals[0];
    return HttpResponse.json({
      ...existing,
      ...body,
      id: params.id,
      updated_at: new Date().toISOString(),
    });
  }),

  http.delete(`${BASE}/referrals/:id`, () => {
    return new HttpResponse(null, { status: 204 });
  }),

  // Item review: approve / reject / unapprove one unit.
  http.post(`${BASE}/referrals/:id/items/:itemId/:action`, ({ params }) => {
    const status = {
      approve: "APPROVED",
      reject: "REJECTED",
      unapprove: "PENDING_REVIEW",
    }[params.action as string];
    if (!status) return new HttpResponse(null, { status: 404 });
    return HttpResponse.json({
      id: params.itemId,
      referral_id: params.id,
      status,
    });
  }),

  // Held units per inventory type; the fixtures hold nothing.
  http.get(`${BASE}/inventory/holds`, ({ request }) => {
    const ids = new URL(request.url).searchParams.getAll("inventory_ids");
    return HttpResponse.json(
      Object.fromEntries(ids.map((id) => [id, { held: 0, holds: [] }]))
    );
  }),
];
