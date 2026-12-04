import { http, HttpResponse } from "msw";

import type {
  CreateBlockedDateInput,
  ScheduleStopType,
  UpdateStopDateInput,
} from "@/common/types";

import { schedulingStore, type StoreResult } from "../fixtures/scheduling";

const BASE = process.env.NEXT_PUBLIC_API_URL;

function respond<T>(result: StoreResult<T>, okStatus = 200) {
  if (!result.ok) {
    return HttpResponse.json(
      { detail: result.message },
      { status: result.status }
    );
  }
  if (result.data === null) return new HttpResponse(null, { status: 204 });
  return HttpResponse.json(result.data, { status: okStatus });
}

const isStopType = (value: string | null): value is ScheduleStopType =>
  value === "pickup" || value === "dropoff";

export const schedulingHandlers = [
  // Order matters: /stops/unscheduled before /stops/:id.
  http.get(`${BASE}/scheduling/stops/unscheduled`, ({ request }) => {
    const params = new URL(request.url).searchParams;
    const type = params.get("type");
    return HttpResponse.json(
      schedulingStore.listUnscheduled(
        isStopType(type) ? type : undefined,
        params.get("search") ?? undefined
      )
    );
  }),

  http.get(`${BASE}/scheduling/stops`, ({ request }) => {
    const weekStart = new URL(request.url).searchParams.get("week_start");
    if (!weekStart) {
      return HttpResponse.json(
        { detail: "week_start is required" },
        { status: 400 }
      );
    }
    return HttpResponse.json(schedulingStore.listWeek(weekStart));
  }),

  http.patch(`${BASE}/scheduling/stops/:id`, async ({ params, request }) => {
    const body = (await request.json()) as UpdateStopDateInput;
    return respond(schedulingStore.setStopDate(String(params.id), body.date));
  }),

  http.get(`${BASE}/scheduling/summary`, ({ request }) => {
    const month = new URL(request.url).searchParams.get("month");
    if (!month) {
      return HttpResponse.json(
        { detail: "month is required" },
        { status: 400 }
      );
    }
    return HttpResponse.json(schedulingStore.monthSummary(month));
  }),

  http.get(`${BASE}/scheduling/blocked-dates`, () => {
    return HttpResponse.json(schedulingStore.listBlocks());
  }),

  http.post(`${BASE}/scheduling/blocked-dates`, async ({ request }) => {
    const body = (await request.json()) as CreateBlockedDateInput;
    return respond(schedulingStore.createBlock(body), 201);
  }),

  http.put(
    `${BASE}/scheduling/blocked-dates/:id`,
    async ({ params, request }) => {
      const body = (await request.json()) as CreateBlockedDateInput;
      return respond(schedulingStore.updateBlock(String(params.id), body));
    }
  ),

  http.delete(`${BASE}/scheduling/blocked-dates/:id`, ({ params }) => {
    return respond(schedulingStore.deleteBlock(String(params.id)));
  }),
];
