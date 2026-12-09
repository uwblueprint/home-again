import { http, HttpResponse } from "msw";
import { admins } from "../fixtures/admins";

const BASE = process.env.NEXT_PUBLIC_API_URL;

// Admins deleted during the session.
const deletedIds = new Set<string>();

const collator = new Intl.Collator(undefined, { sensitivity: "base" });

export const adminsHandlers = [
  // Like the backend: sorted by last name, then first name.
  http.get(`${BASE}/admins`, () => {
    const list = admins
      .filter((admin) => !deletedIds.has(admin.id))
      .sort(
        (a, b) =>
          collator.compare(a.last_name, b.last_name) ||
          collator.compare(a.first_name, b.first_name)
      );
    return HttpResponse.json(list);
  }),

  http.delete(`${BASE}/admins/:id`, ({ params }) => {
    const id = params.id as string;
    if (deletedIds.has(id) || !admins.some((admin) => admin.id === id)) {
      return HttpResponse.json({ detail: "Admin not found" }, { status: 404 });
    }
    deletedIds.add(id);
    return new HttpResponse(null, { status: 204 });
  }),
];
