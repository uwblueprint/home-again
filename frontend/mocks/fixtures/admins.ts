import type { Admin } from "@/common/types";

export const admins: Admin[] = [
  {
    id: "admin-001",
    supabase_user_id: "supabase-admin-001",
    phone_number: "613-555-0111",
    email: "jane.doe@homeagainfb.com",
    first_name: "Jane",
    last_name: "Doe",
    role: "superadmin",
    created_at: "2024-01-15T09:00:00Z",
    updated_at: "2024-06-01T14:30:00Z",
  },
  {
    id: "admin-002",
    supabase_user_id: "supabase-admin-002",
    phone_number: "613-555-0122",
    email: "john.smith@homeagainfb.com",
    first_name: "John",
    last_name: "Smith",
    role: "admin",
    created_at: "2024-02-20T11:00:00Z",
    updated_at: "2024-05-18T09:15:00Z",
  },
  {
    id: "admin-003",
    supabase_user_id: "supabase-admin-003",
    phone_number: "613-555-0133",
    email: "amy.lee@homeagainfb.com",
    first_name: "Amy",
    last_name: "Lee",
    role: "admin",
    created_at: "2024-03-10T08:30:00Z",
    updated_at: "2024-07-22T16:45:00Z",
  },
];
