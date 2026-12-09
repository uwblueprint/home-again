import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";

import ManageAdminsPage from "../page";
import { useAdmins, useDeleteAdmin } from "@/common/hooks/useApi";
import type { Admin } from "@/common/types";

jest.mock("@/common/hooks/useApi");

// Role changes and invites wait 600ms in place of a request.
const AFTER_REQUEST = { timeout: 3000 };

function makeAdmin(overrides: Partial<Admin>): Admin {
  return {
    id: "admin-1",
    supabase_user_id: null,
    first_name: "Wendy",
    last_name: "Xu",
    email: "wendy.xu@homeagainfb.com",
    phone_number: "613-555-0101",
    created_at: "2026-01-15T15:00:00Z",
    updated_at: "2026-01-15T15:00:00Z",
    ...overrides,
  };
}

const admins = [
  makeAdmin({}),
  makeAdmin({
    id: "admin-2",
    first_name: "Marcus",
    last_name: "Bell",
    email: "marcus.bell@homeagainfb.com",
  }),
];

const deleteAdmin = jest.fn();

function mockAdmins(result: Partial<ReturnType<typeof useAdmins>>) {
  (useAdmins as jest.Mock).mockReturnValue({
    data: undefined,
    isLoading: false,
    error: null,
    ...result,
  });
}

function rowFor(name: string) {
  return screen.getByText(name).closest("tr") as HTMLElement;
}

function openRowMenu(row: HTMLElement) {
  fireEvent.click(within(row).getByRole("button"));
}

beforeEach(() => {
  deleteAdmin.mockReset().mockResolvedValue(undefined);
  (useDeleteAdmin as jest.Mock).mockReturnValue({ mutateAsync: deleteAdmin });
  mockAdmins({ data: admins });
});

describe("Manage Admins page: active admins", () => {
  it("lists admins from the API, each shown as an Admin", () => {
    render(<ManageAdminsPage />);

    expect(screen.getByText("Active Admins (2)")).toBeInTheDocument();
    for (const name of ["Wendy Xu", "Marcus Bell"]) {
      expect(within(rowFor(name)).getByText("Admin")).toBeInTheDocument();
    }
    expect(screen.getByText("marcus.bell@homeagainfb.com")).toBeInTheDocument();
  });

  it("shows loading rows without a count while the admins load", () => {
    mockAdmins({ isLoading: true });
    render(<ManageAdminsPage />);

    expect(
      screen.getByRole("tab", { name: "Active Admins" })
    ).toBeInTheDocument();
    expect(screen.queryByText("Wendy Xu")).not.toBeInTheDocument();
  });

  it("shows the error on Active Admins but keeps Invited working", () => {
    mockAdmins({ error: new Error("Request failed with status code 500") });
    render(<ManageAdminsPage />);

    expect(
      screen.getByText("Request failed with status code 500")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("Invited (5)"));
    expect(screen.getAllByText("Invite Pending")).toHaveLength(3);
  });

  it("deletes an admin through the API once their email is typed", async () => {
    render(<ManageAdminsPage />);

    openRowMenu(rowFor("Marcus Bell"));
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete admin" }));

    const input = screen.getByRole("textbox", { name: "Admin email address" });
    fireEvent.change(input, { target: { value: "wendy.xu@homeagainfb.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Remove admin" }));
    expect(
      screen.getByText("Emails do not match. Please try again.")
    ).toBeInTheDocument();
    expect(deleteAdmin).not.toHaveBeenCalled();

    fireEvent.change(input, {
      target: { value: "marcus.bell@homeagainfb.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Remove admin" }));

    expect(await screen.findByText("Admin deleted")).toBeInTheDocument();
    expect(deleteAdmin).toHaveBeenCalledWith("admin-2");
    expect(
      screen.getByText("Marcus Bell has been successfully removed")
    ).toBeInTheDocument();
  });

  it("stays on the delete form with an error when the API call fails", async () => {
    deleteAdmin.mockRejectedValue(new Error("Request failed"));
    render(<ManageAdminsPage />);

    openRowMenu(rowFor("Wendy Xu"));
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete admin" }));
    fireEvent.change(
      screen.getByRole("textbox", { name: "Admin email address" }),
      { target: { value: "wendy.xu@homeagainfb.com" } }
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove admin" }));

    expect(
      await screen.findByText("Couldn't remove this admin. Please try again.")
    ).toBeInTheDocument();
    expect(screen.queryByText("Admin deleted")).not.toBeInTheDocument();
  });

  it("changes an admin's role on the page", async () => {
    render(<ManageAdminsPage />);

    openRowMenu(rowFor("Wendy Xu"));
    fireEvent.click(screen.getByRole("menuitem", { name: /Change to/ }));

    expect(screen.getByText("Change to Superadmin?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(
      await screen.findByText("Role change successful", {}, AFTER_REQUEST)
    ).toBeInTheDocument();
    expect(
      screen.getByText("Wendy Xu is now a Superadmin.")
    ).toBeInTheDocument();
    expect(
      within(rowFor("Wendy Xu")).getByText("Superadmin")
    ).toBeInTheDocument();
  });
});

describe("Manage Admins page: invites", () => {
  function openInvitedTab() {
    render(<ManageAdminsPage />);
    fireEvent.click(screen.getByText("Invited (5)"));
  }

  it("cancels a pending invite", async () => {
    openInvitedTab();

    openRowMenu(rowFor("Amy Lee"));
    fireEvent.click(screen.getByRole("menuitem", { name: "Cancel invite" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(
      await screen.findByText("Admin invite cancelled", {}, AFTER_REQUEST)
    ).toBeInTheDocument();
    expect(screen.getByText("Invited (4)")).toBeInTheDocument();
  });

  it("resends an expired invite from the trash button", async () => {
    openInvitedTab();
    expect(screen.getAllByText("Invite Expired")).toHaveLength(2);

    openRowMenu(rowFor("Wes Turner"));
    expect(screen.getByText("Delete expired invite?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Resend" }));

    expect(
      await screen.findByText("Invite resent", {}, AFTER_REQUEST)
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getAllByText("Invite Expired")).toHaveLength(1)
    );
    expect(screen.getByText("Invited (5)")).toBeInTheDocument();
  });

  it("deletes an expired invite from the trash button", async () => {
    openInvitedTab();

    openRowMenu(rowFor("Wes Turner"));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(
      await screen.findByText("Invite deleted", {}, AFTER_REQUEST)
    ).toBeInTheDocument();
    expect(screen.getByText("Invited (4)")).toBeInTheDocument();
  });
});
