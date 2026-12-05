"""Tests for /api/scheduling: the admin Scheduling board.

The test database is shared and services commit, so each test works in its
own year (see fresh_monday) and only asserts on the records it created.
"""

import itertools
from datetime import date, datetime, time, timedelta
from uuid import uuid4

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select

from app.auth import CurrentUser, get_current_user
from app.database import get_db
from app.main import create_app
from app.models import (
    Admin,
    Client,
    Donation,
    Donor,
    Dropoff,
    Furniture,
    Pickup,
    Referral,
    ReferralItem,
    Route,
)

from conftest import FAKE_USER

_years = itertools.count(2041)


def fresh_monday() -> date:
    """A Monday in a year no other test uses."""
    first = date(next(_years), 1, 1)
    return first + timedelta(days=(7 - first.weekday()) % 7)


@pytest_asyncio.fixture
async def staff(db_session):
    """Link FAKE_USER to an Admin row so require_staff lets the client in."""
    result = await db_session.execute(
        select(Admin).where(Admin.supabase_user_id == str(FAKE_USER.id))
    )
    admin = result.scalar_one_or_none()
    if admin is None:
        admin = Admin(
            supabase_user_id=str(FAKE_USER.id),
            first_name="Sam",
            last_name="Staff",
            email=f"staff-{uuid4().hex}@example.com",
            phone_number="555-0100",
        )
        db_session.add(admin)
        await db_session.commit()
    return admin


def at(day: date, hour: int = 9) -> datetime:
    return datetime.combine(day, time(hour))


async def make_route(db, day: date) -> Route:
    route = Route(date=at(day, 8), status="pending")
    db.add(route)
    await db.commit()
    return route


async def make_pickup(
    db,
    *,
    day: date | None = None,
    route: Route | None = None,
    first_name: str = "Maria",
    items=("Bed Frame", "Bed Frame", "Mattress"),
    donation_status: str = "pending",
    confirmed: bool = False,
) -> Pickup:
    donor = Donor(
        first_name=first_name,
        last_name="Lopez",
        email=f"{uuid4().hex}@example.com",
        phone="555-0101",
    )
    donation = Donation(donor=donor, status=donation_status)
    furniture = [
        Furniture(
            name=name,
            image_url="https://example.com/item.jpg",
            description="An item",
            colour="oak",
            category="beds",
            status="APPROVED",
            donation=donation,
        )
        for name in items
    ]
    pickup = Pickup(
        donation=donation,
        scheduled_date=at(day) if day else None,
        route=route,
        confirmed_at=at(day or date(2040, 1, 1)) if confirmed else None,
    )
    db.add_all([donor, donation, *furniture, pickup])
    await db.commit()
    return pickup


async def make_referral(
    db,
    *,
    first_name: str = "Bob",
    items=("Sofa", "Chair", "Chair"),
    item_status: str = "APPROVED",
) -> Referral:
    client = Client(
        first_name=first_name,
        last_name="Client",
        birthday=date(1985, 3, 15),
        family_type="single",
    )
    referral = Referral(
        client=client,
        requested_items="[]",
        address_line_1="5 Client Ave",
        city="Ottawa",
        status="approved",
    )
    referral_items = [
        ReferralItem(referral=referral, name=name, status=item_status, position=i)
        for i, name in enumerate(items)
    ]
    db.add_all([client, referral, *referral_items])
    await db.commit()
    return referral


async def schedule(client, stop_id: str, day: date | None):
    return await client.patch(
        f"/api/scheduling/stops/{stop_id}",
        json={"date": day.isoformat() if day else None},
    )


async def week(client, monday: date) -> list[dict]:
    resp = await client.get(
        "/api/scheduling/stops", params={"week_start": monday.isoformat()}
    )
    assert resp.status_code == 200, resp.text
    return resp.json()


async def queue(client, **params) -> list[dict]:
    resp = await client.get("/api/scheduling/stops/unscheduled", params=params)
    assert resp.status_code == 200, resp.text
    return resp.json()


def by_id(stops: list[dict]) -> dict[str, dict]:
    return {stop["id"]: stop for stop in stops}


# ---------------------------------------------------------------------------
# Access
# ---------------------------------------------------------------------------


async def test_scheduling_is_staff_only(db_session):
    app = create_app()

    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = lambda: CurrentUser(
        id=uuid4(), email="agent@example.com"
    )
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as ac:
        resp = await ac.get("/api/scheduling/blocked-dates")
    assert resp.status_code == 403


# ---------------------------------------------------------------------------
# Reading
# ---------------------------------------------------------------------------


async def test_week_lists_pickups_and_dropoffs_as_stops(client, staff, db_session):
    monday = fresh_monday()
    wednesday = monday + timedelta(days=2)
    first_route = await make_route(db_session, wednesday)
    second_route = await make_route(db_session, wednesday)

    on_route = await make_pickup(db_session, day=wednesday, route=second_route)
    next_week = await make_pickup(db_session, day=monday + timedelta(days=7))
    referral = await make_referral(db_session)
    # A drop-off dated only by its route (made through /api/dropoffs).
    for item in referral.items:
        item.status = "SCHEDULED"
        db_session.add(
            Dropoff(
                referral_id=referral.id,
                referral_item_id=item.id,
                route_id=first_route.id,
            )
        )
    await db_session.commit()

    stops = by_id(await week(client, monday))

    pickup = stops[f"pickup:{on_route.id}"]
    assert pickup == {
        "id": f"pickup:{on_route.id}",
        "request_id": f"DR-{on_route.donation_id[:8].upper()}",
        "donor_name": "Maria Lopez",
        "type": "pickup",
        "items": [
            {"name": "Bed Frame", "quantity": 2},
            {"name": "Mattress", "quantity": 1},
        ],
        "date": wednesday.isoformat(),
        "route_id": second_route.id,
        "route_number": 2,
        "moved_from": None,
    }
    assert f"pickup:{next_week.id}" not in stops

    dropoff = stops[f"dropoff:{referral.id}:{wednesday.isoformat()}"]
    assert dropoff["donor_name"] == "Bob Client"
    assert dropoff["request_id"] == f"RF-{referral.id[:8].upper()}"
    assert dropoff["items"] == [
        {"name": "Sofa", "quantity": 1},
        {"name": "Chair", "quantity": 2},
    ]
    assert dropoff["route_number"] == 1


async def test_queue_has_unscheduled_pickups_and_approved_referral_items(
    client, staff, db_session
):
    waiting = await make_pickup(db_session, first_name="Queued")
    done = await make_pickup(db_session, donation_status="completed")
    referral = await make_referral(db_session, first_name="Priya")
    in_review = await make_referral(db_session, item_status="PENDING_REVIEW")

    stops = by_id(await queue(client))

    assert stops[f"pickup:{waiting.id}"]["date"] is None
    assert f"pickup:{done.id}" not in stops
    assert stops[f"dropoff:{referral.id}"]["items"] == [
        {"name": "Sofa", "quantity": 1},
        {"name": "Chair", "quantity": 2},
    ]
    assert f"dropoff:{in_review.id}" not in stops


async def test_queue_filters_by_type_and_search(client, staff, db_session):
    pickup = await make_pickup(db_session, first_name="Zebulon")
    referral = await make_referral(db_session, first_name="Xanthe")

    assert f"pickup:{pickup.id}" not in by_id(await queue(client, type="dropoff"))
    assert f"dropoff:{referral.id}" not in by_id(await queue(client, type="pickup"))

    found = by_id(await queue(client, search="zebul"))
    assert f"pickup:{pickup.id}" in found
    assert f"dropoff:{referral.id}" not in found

    request_id = f"RF-{referral.id[:8]}".lower()
    assert f"dropoff:{referral.id}" in by_id(await queue(client, search=request_id))


async def test_month_summary_counts_stops_per_day(client, staff, db_session):
    monday = fresh_monday()
    await make_pickup(db_session, day=monday)
    await make_pickup(db_session, day=monday)
    referral = await make_referral(db_session)
    await schedule(client, f"dropoff:{referral.id}", monday)

    month = monday.strftime("%Y-%m")
    resp = await client.get("/api/scheduling/summary", params={"month": month})
    assert resp.status_code == 200, resp.text
    days = {day["date"]: day for day in resp.json()}

    assert len(days) >= 28
    # The referral's three items are one stop.
    assert days[monday.isoformat()] == {
        "date": monday.isoformat(),
        "pickups": 2,
        "dropoffs": 1,
    }

    bad = await client.get("/api/scheduling/summary", params={"month": "2041-1"})
    assert bad.status_code == 422


# ---------------------------------------------------------------------------
# Scheduling, moving and unscheduling
# ---------------------------------------------------------------------------


async def test_schedule_move_and_unschedule_a_pickup(client, staff, db_session):
    monday = fresh_monday()
    tuesday = monday + timedelta(days=1)
    route = await make_route(db_session, monday)
    pickup = await make_pickup(db_session, day=monday, route=route, confirmed=True)
    stop_id = f"pickup:{pickup.id}"

    moved = await schedule(client, stop_id, tuesday)
    assert moved.status_code == 200, moved.text
    stop = moved.json()
    assert stop["date"] == tuesday.isoformat()
    assert stop["route_id"] is None
    assert stop["route_number"] is None
    assert stop["moved_from"] == monday.isoformat()
    await db_session.refresh(pickup)
    # The donor has to confirm the new date.
    assert pickup.confirmed_at is None

    unscheduled = await schedule(client, stop_id, None)
    assert unscheduled.json()["date"] is None
    assert unscheduled.json()["moved_from"] is None
    assert stop_id in by_id(await queue(client))

    rescheduled = await schedule(client, stop_id, monday)
    assert rescheduled.json()["date"] == monday.isoformat()
    assert rescheduled.json()["moved_from"] is None


async def test_schedule_move_and_unschedule_a_referral(client, staff, db_session):
    monday = fresh_monday()
    thursday = monday + timedelta(days=3)
    referral = await make_referral(db_session)

    scheduled = await schedule(client, f"dropoff:{referral.id}", monday)
    assert scheduled.status_code == 200, scheduled.text
    stop = scheduled.json()
    assert stop["id"] == f"dropoff:{referral.id}:{monday.isoformat()}"
    assert stop["date"] == monday.isoformat()
    assert f"dropoff:{referral.id}" not in by_id(await queue(client))

    items = (
        (
            await db_session.execute(
                select(ReferralItem).where(ReferralItem.referral_id == referral.id)
            )
        )
        .scalars()
        .all()
    )
    for item in items:
        await db_session.refresh(item)
    assert {item.status for item in items} == {"SCHEDULED"}

    # Dispatch puts it on a route, then it's moved to Thursday.
    route = await make_route(db_session, monday)
    dropoffs = (
        (
            await db_session.execute(
                select(Dropoff).where(Dropoff.referral_id == referral.id)
            )
        )
        .scalars()
        .all()
    )
    for dropoff in dropoffs:
        dropoff.route_id = route.id
    await db_session.commit()

    moved = (await schedule(client, stop["id"], thursday)).json()
    assert moved["id"] == f"dropoff:{referral.id}:{thursday.isoformat()}"
    assert moved["route_id"] is None
    assert moved["moved_from"] == monday.isoformat()

    back = await schedule(client, moved["id"], None)
    assert back.status_code == 200, back.text
    assert back.json()["id"] == f"dropoff:{referral.id}"
    assert back.json()["date"] is None
    remaining = (
        (
            await db_session.execute(
                select(Dropoff).where(Dropoff.referral_id == referral.id)
            )
        )
        .scalars()
        .all()
    )
    assert remaining == []
    for item in items:
        await db_session.refresh(item)
    assert {item.status for item in items} == {"APPROVED"}


async def test_cannot_schedule_onto_a_blocked_day(client, staff, db_session):
    monday = fresh_monday()
    pickup = await make_pickup(db_session)
    block = await client.post(
        "/api/scheduling/blocked-dates",
        json={"start_date": monday.isoformat(), "end_date": monday.isoformat()},
    )
    assert block.status_code == 201, block.text

    resp = await schedule(client, f"pickup:{pickup.id}", monday)
    assert resp.status_code == 409
    assert resp.json()["detail"] == "That day is blocked"


async def test_unknown_stops_are_404(client, staff):
    for stop_id in ["pickup:nope", "dropoff:nope", "dropoff:x:not-a-date", "bogus"]:
        resp = await schedule(client, stop_id, date(2041, 1, 1))
        assert resp.status_code == 404, stop_id


# ---------------------------------------------------------------------------
# Blocked dates
# ---------------------------------------------------------------------------


async def test_create_edit_and_delete_a_blocked_date(client, staff):
    monday = fresh_monday()
    friday = monday + timedelta(days=4)

    created = await client.post(
        "/api/scheduling/blocked-dates",
        json={
            "start_date": monday.isoformat(),
            "end_date": friday.isoformat(),
            "reason": "  Warehouse inventory  ",
        },
    )
    assert created.status_code == 201, created.text
    block = created.json()
    assert block["reason"] == "Warehouse inventory"

    listed = await client.get("/api/scheduling/blocked-dates")
    assert block in listed.json()

    # Editing a block doesn't clash with itself.
    edited = await client.put(
        f"/api/scheduling/blocked-dates/{block['id']}",
        json={"start_date": monday.isoformat(), "end_date": monday.isoformat()},
    )
    assert edited.status_code == 200, edited.text
    assert edited.json()["end_date"] == monday.isoformat()
    assert edited.json()["reason"] is None

    deleted = await client.delete(f"/api/scheduling/blocked-dates/{block['id']}")
    assert deleted.status_code == 204
    missing = await client.delete(f"/api/scheduling/blocked-dates/{block['id']}")
    assert missing.status_code == 404


async def test_blocked_date_validation(client, staff):
    monday = fresh_monday()
    url = "/api/scheduling/blocked-dates"

    backwards = await client.post(
        url,
        json={
            "start_date": (monday + timedelta(days=2)).isoformat(),
            "end_date": monday.isoformat(),
        },
    )
    assert backwards.status_code == 400

    too_long = await client.post(
        url,
        json={
            "start_date": monday.isoformat(),
            "end_date": monday.isoformat(),
            "reason": "x" * 31,
        },
    )
    assert too_long.status_code == 422

    first = await client.post(
        url,
        json={
            "start_date": monday.isoformat(),
            "end_date": (monday + timedelta(days=2)).isoformat(),
        },
    )
    assert first.status_code == 201
    overlap = await client.post(
        url,
        json={
            "start_date": (monday + timedelta(days=2)).isoformat(),
            "end_date": (monday + timedelta(days=4)).isoformat(),
        },
    )
    assert overlap.status_code == 409

    second = await client.post(
        url,
        json={
            "start_date": (monday + timedelta(days=7)).isoformat(),
            "end_date": (monday + timedelta(days=7)).isoformat(),
        },
    )
    widened = await client.put(
        f"{url}/{second.json()['id']}",
        json={
            "start_date": (monday + timedelta(days=1)).isoformat(),
            "end_date": (monday + timedelta(days=7)).isoformat(),
        },
    )
    assert widened.status_code == 409


async def test_blocking_days_sends_their_stops_back_to_the_queue(
    client, staff, db_session
):
    monday = fresh_monday()
    route = await make_route(db_session, monday)
    pickup = await make_pickup(db_session, day=monday, route=route, confirmed=True)
    referral = await make_referral(db_session)
    await schedule(client, f"dropoff:{referral.id}", monday)
    elsewhere = await make_pickup(db_session, day=monday + timedelta(days=1))

    resp = await client.post(
        "/api/scheduling/blocked-dates",
        json={"start_date": monday.isoformat(), "end_date": monday.isoformat()},
    )
    assert resp.status_code == 201, resp.text

    on_week = by_id(await week(client, monday))
    assert f"pickup:{pickup.id}" not in on_week
    assert f"dropoff:{referral.id}:{monday.isoformat()}" not in on_week
    assert f"pickup:{elsewhere.id}" in on_week

    queued = by_id(await queue(client))
    assert queued[f"pickup:{pickup.id}"]["route_id"] is None
    assert f"dropoff:{referral.id}" in queued
    await db_session.refresh(pickup)
    assert pickup.route_id is None
    assert pickup.confirmed_at is None
