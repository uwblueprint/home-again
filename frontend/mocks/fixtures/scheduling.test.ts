import { createSchedulingStore } from "./scheduling";

// Wednesday, March 25 2026 → this week is Mon Mar 23 to Sun Mar 29.
const TODAY = new Date(2026, 2, 25);

describe("scheduling mock store", () => {
  it("fills the current week with stops, matching the Figma counts", () => {
    const store = createSchedulingStore(TODAY);
    const week = store.listWeek("2026-03-23");
    const perDay = (date: string) =>
      week.filter((stop) => stop.date === date).length;

    expect(perDay("2026-03-23")).toBe(4);
    expect(perDay("2026-03-24")).toBe(0);
    expect(perDay("2026-03-25")).toBe(8);
    expect(week.every((stop) => stop.date! <= "2026-03-29")).toBe(true);
  });

  it("puts the first stop of this Monday on Route 1", () => {
    const store = createSchedulingStore(TODAY);
    const monday = store
      .listWeek("2026-03-23")
      .filter((stop) => stop.date === "2026-03-23");
    expect(monday[0].route_number).toBe(1);
    expect(monday[1].route_number).toBeNull();
  });

  it("has a To Schedule queue of 23 dropoffs and 15 pickups", () => {
    const store = createSchedulingStore(TODAY);
    expect(store.listUnscheduled("dropoff")).toHaveLength(23);
    expect(store.listUnscheduled("pickup")).toHaveLength(15);
    expect(store.listUnscheduled()).toHaveLength(38);
  });

  it("searches the queue by donor name or request ID", () => {
    const store = createSchedulingStore(TODAY);
    const [first] = store.listUnscheduled("dropoff");

    expect(
      store.listUnscheduled(undefined, first.request_id.toLowerCase())
    ).toEqual([first]);
    const byName = store.listUnscheduled(undefined, first.donor_name);
    expect(byName).toContain(first);
    expect(store.listUnscheduled(undefined, "no such donor")).toEqual([]);
  });

  it("schedules a stop from the queue", () => {
    const store = createSchedulingStore(TODAY);
    const [stop] = store.listUnscheduled("pickup");

    const result = store.setStopDate(stop.id, "2026-03-26");

    expect(result.ok).toBe(true);
    expect(store.listUnscheduled("pickup")).toHaveLength(14);
    expect(store.listWeek("2026-03-23")).toContainEqual(
      expect.objectContaining({ id: stop.id, date: "2026-03-26" })
    );
  });

  it("clears the route when a stop moves to another day", () => {
    const store = createSchedulingStore(TODAY);
    const onRoute = store
      .listWeek("2026-03-23")
      .find((stop) => stop.route_number === 1)!;

    store.setStopDate(onRoute.id, "2026-03-25");

    expect(onRoute.date).toBe("2026-03-25");
    expect(onRoute.route_id).toBeNull();
    expect(onRoute.route_number).toBeNull();
  });

  it("unschedules a stop back to the queue", () => {
    const store = createSchedulingStore(TODAY);
    const [stop] = store.listWeek("2026-03-23");

    store.setStopDate(stop.id, null);

    expect(store.listUnscheduled()).toContain(stop);
  });

  it("refuses to schedule onto a blocked day", () => {
    const store = createSchedulingStore(TODAY);
    // Next Tuesday is blocked in the fixture.
    expect(store.isBlocked("2026-03-31")).toBe(true);
    const [stop] = store.listUnscheduled();

    const result = store.setStopDate(stop.id, "2026-03-31");

    expect(result).toEqual({
      ok: false,
      status: 409,
      message: "That day is blocked",
    });
    expect(stop.date).toBeNull();
  });

  it("has no stops on blocked days", () => {
    const store = createSchedulingStore(TODAY);
    expect(
      store.listWeek("2026-03-30").filter((s) => s.date === "2026-03-31")
    ).toEqual([]);
  });

  it("summarises pickups and dropoffs per day for a month", () => {
    const store = createSchedulingStore(TODAY);
    const march = store.monthSummary("2026-03");

    expect(march).toHaveLength(31);
    expect(march.find((day) => day.date === "2026-03-25")).toEqual({
      date: "2026-03-25",
      pickups: 2,
      dropoffs: 6,
    });
  });

  it("creates, edits and deletes blocked dates", () => {
    const store = createSchedulingStore(TODAY);
    const created = store.createBlock({
      start_date: "2026-04-10",
      end_date: "2026-04-12",
      reason: "  Holiday  ",
    });
    if (!created.ok) throw new Error(created.message);
    expect(created.data.reason).toBe("Holiday");
    expect(store.isBlocked("2026-04-11")).toBe(true);

    store.updateBlock(created.data.id, {
      start_date: "2026-04-10",
      end_date: "2026-04-10",
      reason: "",
    });
    expect(store.isBlocked("2026-04-11")).toBe(false);
    expect(
      store.listBlocks().find((b) => b.id === created.data.id)?.reason
    ).toBeNull();

    expect(store.deleteBlock(created.data.id).ok).toBe(true);
    expect(store.isBlocked("2026-04-10")).toBe(false);
  });

  it("refuses a block whose end is before its start", () => {
    const store = createSchedulingStore(TODAY);
    const result = store.createBlock({
      start_date: "2026-04-12",
      end_date: "2026-04-10",
    });
    expect(result.ok).toBe(false);
  });
});
