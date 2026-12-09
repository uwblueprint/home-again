import type { Admin } from "@/common/types";

const CREATED_AT = "2026-01-15T15:00:00Z";

/** `hasLogin: false` is an admin record not yet linked to a Supabase user. */
function admin(
  n: number,
  first_name: string,
  last_name: string,
  hasLogin = true
): Admin {
  return {
    id: `admin-${String(n).padStart(3, "0")}`,
    supabase_user_id: hasLogin
      ? `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`
      : null,
    first_name,
    last_name,
    email: `${first_name}.${last_name}@homeagainfb.com`.toLowerCase(),
    phone_number: `613-555-01${String(n).padStart(2, "0")}`,
    created_at: CREATED_AT,
    updated_at: CREATED_AT,
  };
}

export const admins: Admin[] = [
  admin(1, "Wendy", "Xu"),
  admin(2, "Marcus", "Bell"),
  admin(3, "Priya", "Raman"),
  admin(4, "Daniel", "Okafor"),
  admin(5, "Sofia", "Moreau"),
  admin(6, "Liam", "Fraser"),
  admin(7, "Hana", "Kim"),
  admin(8, "Tom", "Gagnon", false),
];
