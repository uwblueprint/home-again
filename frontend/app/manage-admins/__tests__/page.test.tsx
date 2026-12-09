import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";

import ManageAdminsPage from "../page";

// The page waits 600ms in place of a request.
const AFTER_REQUEST = { timeout: 3000 };

function clickMenuItem(name: string | RegExp) {
  fireEvent.click(screen.getByRole("menuitem", { name }));
}

function openRowMenu(testId: string) {
  fireEvent.click(within(screen.getByTestId(testId)).getByRole("button"));
}

describe("Manage Admins page", () => {
  it("changes an admin's role", async () => {
    render(<ManageAdminsPage />);

    // The second mock admin is an Admin.
    const row = screen.getByTestId("active-admins-data-table-row-1");
    expect(within(row).getByText("Admin")).toBeInTheDocument();

    openRowMenu("active-admins-data-table-row-1");
    clickMenuItem(/Change to/);

    expect(screen.getByText("Change to Superadmin?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(
      await screen.findByText("Role change successful", {}, AFTER_REQUEST)
    ).toBeInTheDocument();
    expect(
      screen.getByText("Jane Doe is now a Superadmin.")
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId("active-admins-data-table-row-1")).getByText(
        "Superadmin"
      )
    ).toBeInTheDocument();
  });

  it("deletes an admin once their email is typed", async () => {
    render(<ManageAdminsPage />);
    expect(screen.getByText("Active Admins (2)")).toBeInTheDocument();

    openRowMenu("active-admins-data-table-row-0");
    clickMenuItem("Delete admin");

    const input = screen.getByRole("textbox", { name: "Admin email address" });
    fireEvent.change(input, { target: { value: "wrong@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Remove admin" }));
    expect(
      screen.getByText("Emails do not match. Please try again.")
    ).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "user@homeagainfb.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Remove admin" }));

    expect(
      await screen.findByText("Admin deleted", {}, AFTER_REQUEST)
    ).toBeInTheDocument();
    expect(screen.getByText("Active Admins (1)")).toBeInTheDocument();
  });

  it("cancels a pending invite", async () => {
    render(<ManageAdminsPage />);
    fireEvent.click(screen.getByText("Invited (5)"));

    // Expired invites sort first; the third row is the first pending one.
    const row = screen.getByTestId("invited-admins-data-table-row-2");
    expect(within(row).getByText("Invite Pending")).toBeInTheDocument();

    openRowMenu("invited-admins-data-table-row-2");
    clickMenuItem("Cancel invite");
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(
      await screen.findByText("Admin invite cancelled", {}, AFTER_REQUEST)
    ).toBeInTheDocument();
    expect(screen.getByText("Invited (4)")).toBeInTheDocument();
  });

  it("resends an expired invite from the trash button", async () => {
    render(<ManageAdminsPage />);
    fireEvent.click(screen.getByText("Invited (5)"));
    expect(screen.getAllByText("Invite Expired")).toHaveLength(2);

    openRowMenu("invited-admins-data-table-row-0");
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
    render(<ManageAdminsPage />);
    fireEvent.click(screen.getByText("Invited (5)"));

    openRowMenu("invited-admins-data-table-row-0");
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(
      await screen.findByText("Invite deleted", {}, AFTER_REQUEST)
    ).toBeInTheDocument();
    expect(screen.getByText("Invited (4)")).toBeInTheDocument();
  });
});
