import { http, HttpResponse } from "msw";
import { admins } from "../fixtures/admins";
import type { Admin } from "@/common/types";

const BASE = process.env.NEXT_PUBLIC_API_URL;

// In-memory store for admin updates made during the session
const updatedAdmins = new Map<string, Admin>();
const deletedAdminIds = new Set<string>();

export const adminsHandlers = [
  http.get(`${BASE}/admins`, () => {
    return HttpResponse.json(
      admins
        .filter((a) => !deletedAdminIds.has(a.id))
        .map((a) => updatedAdmins.get(a.id) ?? a)
    );
  }),

  http.get(`${BASE}/admins/:id`, ({ params }) => {
    const id = params.id as string;
    if (deletedAdminIds.has(id)) {
      return HttpResponse.json({ detail: "Admin not found" }, { status: 404 });
    }
    const admin = updatedAdmins.get(id) ?? admins.find((a) => a.id === id);
    if (!admin) {
      return HttpResponse.json({ detail: "Admin not found" }, { status: 404 });
    }
    return HttpResponse.json(admin);
  }),

  http.put(`${BASE}/admins/:id`, async ({ params, request }) => {
    const id = params.id as string;
    const body = (await request.json()) as Partial<Admin>;
    const existing =
      updatedAdmins.get(id) ?? admins.find((a) => a.id === id) ?? admins[0];
    const updated: Admin = {
      ...existing,
      ...body,
      id,
      updated_at: new Date().toISOString(),
    };
    updatedAdmins.set(id, updated);
    return HttpResponse.json(updated);
  }),

  http.delete(`${BASE}/admins/:id`, ({ params }) => {
    const id = params.id as string;
    deletedAdminIds.add(id);
    updatedAdmins.delete(id);
    return new HttpResponse(null, { status: 204 });
  }),
];
