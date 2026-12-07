import { act, fireEvent, render, screen, within } from "@testing-library/react";

import RoutesSchedulingPage from "./page";
import type { BlockedDate, ScheduledStop } from "./api";
import {
  useBlockedDates,
  useCreateBlockedDate,
  useDeleteBlockedDate,
  useMonthSummary,
  useMoveStop,
  useScheduleStop,
  useStopCountBetween,
  useUnscheduledStops,
  useUpdateBlockedDate,
  useWeekSchedule,
} from "./hooks";

// The data hooks are mocked; useScheduleParams is real and reads the URL.
jest.mock("./hooks", () => ({
  ...jest.requireActual("./hooks"),
  useWeekSchedule: jest.fn(),
  useMonthSummary: jest.fn(),
  useUnscheduledStops: jest.fn(),
  useBlockedDates: jest.fn(),
  useStopCountBetween: jest.fn(),
  useScheduleStop: jest.fn(),
  useMoveStop: jest.fn(),
  useCreateBlockedDate: jest.fn(),
  useUpdateBlockedDate: jest.fn(),
  useDeleteBlockedDate: jest.fn(),
}));

const mockReplace = jest.fn();
let mockSearch = "";
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
  usePathname: () => "/routes-scheduling",
  useSearchParams: () => new URLSearchParams(mockSearch),
}));

const stop = (
  id: string,
  donorName: string,
  date: string | null,
  routeNumber: number | null = null
): ScheduledStop => ({
  id,
  donorName,
  requestId: `RF-${id}`,
  type: "dropoff",
  items: [{ name: "Bed Frame", quantity: 2 }],
  date,
  routeId: routeNumber ? `route-${date}` : null,
  routeNumber,
  movedFrom: null,
});

// Week of Mon Mar 23 2026. Tuesday is blocked; Wednesday has no stops.
const WEEK_STOPS = [stop("s1", "Maria Lopez", "2026-03-23", 1)];
const QUEUE = [stop("q1", "James Chen", null), stop("q2", "Ana Silva", null)];
const BLOCK: BlockedDate = {
  id: "block-1",
  startDate: "2026-03-24",
  endDate: "2026-03-24",
  reason: "Team out",
};

const query = <T,>(data: T) => ({ data, error: null, isPending: false });
const mutation = () => ({
  mutate: jest.fn(),
  mutateAsync: jest.fn().mockResolvedValue({}),
  isPending: false,
});

let scheduleStop: ReturnType<typeof mutation>;
let updateBlock: ReturnType<typeof mutation>;

beforeEach(() => {
  mockReplace.mockReset();
  mockSearch = "date=2026-03-23";
  scheduleStop = mutation();
  updateBlock = mutation();
  (useWeekSchedule as jest.Mock).mockReturnValue(query(WEEK_STOPS));
  (useMonthSummary as jest.Mock).mockReturnValue(query([]));
  (useUnscheduledStops as jest.Mock).mockReturnValue(query(QUEUE));
  (useBlockedDates as jest.Mock).mockReturnValue(query([BLOCK]));
  (useStopCountBetween as jest.Mock).mockReturnValue(0);
  (useScheduleStop as jest.Mock).mockReturnValue(scheduleStop);
  (useMoveStop as jest.Mock).mockReturnValue(mutation());
  (useCreateBlockedDate as jest.Mock).mockReturnValue(mutation());
  (useUpdateBlockedDate as jest.Mock).mockReturnValue(updateBlock);
  (useDeleteBlockedDate as jest.Mock).mockReturnValue(mutation());
});

describe("RoutesSchedulingPage", () => {
  it("shows the week from the URL with the To Schedule queue", () => {
    render(<RoutesSchedulingPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: /Mon, Mar 23/ })
    ).toBeInTheDocument();
    const monday = screen.getByRole("region", { name: "Monday, March 23" });
    expect(within(monday).getByText("Maria Lopez")).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("region", { name: "Tuesday, March 24" })
      ).getByText("Operations closed for the day")
    ).toBeInTheDocument();

    const queue = screen.getByRole("complementary", { name: "To Schedule" });
    expect(within(queue).getByText("2 stops to schedule")).toBeInTheDocument();
    expect(within(queue).getByText("James Chen")).toBeInTheDocument();
  });

  it("keeps the selected day in the URL", () => {
    render(<RoutesSchedulingPage />);

    fireEvent.click(
      screen.getByRole("button", { name: /^Wednesday, March 25/ })
    );

    expect(mockReplace).toHaveBeenCalledWith(
      "/routes-scheduling?date=2026-03-25&day=2026-03-25",
      { scroll: false }
    );
  });

  it("moves to the next week and clears the selected day", () => {
    mockSearch = "date=2026-03-25&day=2026-03-25";
    render(<RoutesSchedulingPage />);

    fireEvent.click(screen.getByRole("button", { name: "Next week" }));

    expect(mockReplace).toHaveBeenCalledWith(
      "/routes-scheduling?date=2026-04-01",
      { scroll: false }
    );
  });

  it("shows the week of a linked day even without a date", () => {
    mockSearch = "day=2026-04-08";
    render(<RoutesSchedulingPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: /Mon, Apr 6/ })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Wednesday, April 8/ })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("shows the error when moving a stop fails", async () => {
    const failing = mutation();
    failing.mutateAsync.mockRejectedValue({
      response: { data: { detail: "That day is blocked" } },
    });
    (useScheduleStop as jest.Mock).mockReturnValue(failing);
    render(<RoutesSchedulingPage />);

    const wednesday = screen.getByRole("region", {
      name: "Wednesday, March 25",
    });
    fireEvent.click(
      within(wednesday).getByRole("button", { name: "Add a stop" })
    );
    const dialog = screen.getByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Add James Chen" })
    );
    await act(async () => {
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Add 1 stop" })
      );
    });

    expect(
      await screen.findByText("Couldn't add that stop. That day is blocked")
    ).toBeInTheDocument();
  });

  it("opens Add Stops for an empty day and schedules the picked stops", async () => {
    render(<RoutesSchedulingPage />);

    const wednesday = screen.getByRole("region", {
      name: "Wednesday, March 25",
    });
    fireEvent.click(
      within(wednesday).getByRole("button", { name: "Add a stop" })
    );
    const dialog = screen.getByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Add James Chen" })
    );
    await act(async () => {
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Add 1 stop" })
      );
    });

    expect(scheduleStop.mutateAsync).toHaveBeenCalledWith({
      stopId: "q1",
      date: "2026-03-25",
    });
  });

  it("opens the week with the day selected from the month view", () => {
    mockSearch = "view=month&date=2026-03-01";
    render(<RoutesSchedulingPage />);

    expect(
      screen.getByText("Please enter weekly schedule view to schedule stops")
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Friday, March 13/ }));

    expect(mockReplace).toHaveBeenCalledWith(
      "/routes-scheduling?date=2026-03-13&day=2026-03-13",
      { scroll: false }
    );
  });

  it("edits a blocked day, warns about stops and shows a save error", () => {
    mockSearch = "view=month&date=2026-03-01";
    (useStopCountBetween as jest.Mock).mockReturnValue(3);
    const { rerender } = render(<RoutesSchedulingPage />);

    fireEvent.click(
      screen.getByRole("button", { name: /^Tuesday, March 24, blocked/ })
    );
    const dialog = screen.getByRole("dialog", {
      name: "Edit Blocked Availability",
    });
    expect(
      within(dialog).getByText(
        "3 stops on these dates will move back to To Schedule."
      )
    ).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Save Block" }));
    expect(updateBlock.mutate).toHaveBeenCalledWith(
      {
        id: "block-1",
        startDate: "2026-03-24",
        endDate: "2026-03-24",
        reason: "Team out",
      },
      expect.any(Object)
    );

    // Saving: Cancel can't close it, so the result lands on this dialog.
    (useUpdateBlockedDate as jest.Mock).mockReturnValue({
      ...updateBlock,
      isPending: true,
    });
    rerender(<RoutesSchedulingPage />);
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(
      screen.getByRole("dialog", { name: "Edit Blocked Availability" })
    ).toBeInTheDocument();

    const [, options] = updateBlock.mutate.mock.calls[0];
    act(() =>
      options.onError({
        response: { data: { detail: "These dates overlap a block" } },
      })
    );
    expect(
      within(screen.getByRole("dialog")).getByText(
        "These dates overlap a block"
      )
    ).toBeInTheDocument();
  });
});
