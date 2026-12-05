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

  it("remembers where a stop was moved off its route from", () => {
    const store = createSchedulingStore(TODAY);
    const onRoute = store
      .listWeek("2026-03-23")
      .find((stop) => stop.route_number === 1)!;
    expect(onRoute.moved_from).toBeNull();

    store.setStopDate(onRoute.id, "2026-03-25");
    expect(onRoute.moved_from).toBe("2026-03-23");

    store.setStopDate(onRoute.id, null);
    expect(onRoute.moved_from).toBeNull();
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

  it("sends stops on newly blocked days back to the queue, off their route", () => {
    const store = createSchedulingStore(TODAY);
    const onMonday = store
      .listWeek("2026-03-23")
      .filter((stop) => stop.date === "2026-03-23");
    expect(onMonday.some((stop) => stop.route_number === 1)).toBe(true);
    const queueBefore = store.listUnscheduled().length;

    store.createBlock({ start_date: "2026-03-23", end_date: "2026-03-23" });

    expect(
      store.listWeek("2026-03-23").filter((s) => s.date === "2026-03-23")
    ).toHaveLength(0);
    expect(store.listUnscheduled()).toHaveLength(queueBefore + onMonday.length);
    for (const stop of onMonday) {
      expect(stop.date).toBeNull();
      expect(stop.route_id).toBeNull();
      expect(stop.route_number).toBeNull();
    }
  });

  it("unschedules stops when a block is widened to cover them", () => {
    const store = createSchedulingStore(TODAY);
    const created = store.createBlock({
      start_date: "2026-03-28",
      end_date: "2026-03-28",
    });
    if (!created.ok) throw new Error(created.message);
    const onFriday = store
      .listWeek("2026-03-23")
      .filter((stop) => stop.date === "2026-03-27");
    expect(onFriday.length).toBeGreaterThan(0);

    store.updateBlock(created.data.id, {
      start_date: "2026-03-27",
      end_date: "2026-03-28",
    });

    expect(
      store.listWeek("2026-03-23").filter((s) => s.date === "2026-03-27")
    ).toHaveLength(0);
  });

  it("refuses a block whose end is before its start", () => {
    const store = createSchedulingStore(TODAY);
    const result = store.createBlock({
      start_date: "2026-04-12",
      end_date: "2026-04-10",
    });
    expect(result.ok).toBe(false);
  });

  it("refuses a block that overlaps an existing one with a 409", () => {
    const store = createSchedulingStore(TODAY);
    // The fixture blocks Tue Mar 31 and Apr 13 to 15.
    const result = store.createBlock({
      start_date: "2026-03-30",
      end_date: "2026-04-01",
    });
    expect(result).toMatchObject({ ok: false, status: 409 });
    expect(store.isBlocked("2026-03-30")).toBe(false);
  });

  it("lets a block be edited without clashing with itself", () => {
    const store = createSchedulingStore(TODAY);
    const [first, second] = store.listBlocks();

    expect(
      store.updateBlock(first.id, {
        start_date: first.start_date,
        end_date: first.end_date,
        reason: "Moved",
      }).ok
    ).toBe(true);
    expect(
      store.updateBlock(first.id, {
        start_date: first.start_date,
        end_date: second.start_date,
      })
    ).toMatchObject({ ok: false, status: 409 });
  });
});
