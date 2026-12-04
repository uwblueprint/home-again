import { toBlockedDate, toScheduledStop } from "./api";

describe("scheduling API mapping", () => {
  it("maps a stop record to camelCase", () => {
    expect(
      toScheduledStop({
        id: "stop-1",
        request_id: "DR-1001",
        donor_name: "Maria Lopez",
        type: "pickup",
        items: [{ name: "Sofa", quantity: 1 }],
        date: "2026-03-24",
        route_id: "route-1",
        route_number: 1,
        moved_from: null,
      })
    ).toEqual({
      id: "stop-1",
      requestId: "DR-1001",
      donorName: "Maria Lopez",
      type: "pickup",
      items: [{ name: "Sofa", quantity: 1 }],
      date: "2026-03-24",
      routeId: "route-1",
      routeNumber: 1,
      movedFrom: null,
    });
  });

  it("maps a blocked date record to camelCase", () => {
    expect(
      toBlockedDate({
        id: "block-1",
        start_date: "2026-03-02",
        end_date: "2026-03-10",
        reason: "Team is out of office",
      })
    ).toEqual({
      id: "block-1",
      startDate: "2026-03-02",
      endDate: "2026-03-10",
      reason: "Team is out of office",
    });
  });
});
