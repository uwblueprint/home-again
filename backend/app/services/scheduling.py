"""
Scheduling service: the stops on the admin Scheduling board, and blocked dates.

A stop is one card on the board:

- A pickup is one Pickup row (one donation). Id ``pickup:<pickup id>``.
- A dropoff is one referral's items for one day. Drop-offs are per referral
  item, so a referral's drop-offs on the same day are grouped:
  ``dropoff:<referral id>:<yyyy-mm-dd>``. Its approved items that aren't
  scheduled yet are one queue stop: ``dropoff:<referral id>``.

A stop's day is its scheduled_date, or its route's date when that's unset.
Scheduling a queued dropoff creates a Dropoff per approved item (the item
moves to SCHEDULED); unscheduling releases them (back to APPROVED), the same
as cancelling a drop-off. Delivered items never show on the board.

The frontend's mock store (frontend/mocks/fixtures/scheduling.ts) is the
reference behaviour.
"""

from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from typing import Literal

from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..enums import DonationStatus, FurnitureStatus, ReferralItemStatus, ReferralStatus
from ..models import (
    BlockedDate,
    Donation,
    Dropoff,
    Pickup,
    Referral,
    ReferralItem,
    Route,
)
from ..schemas import BlockedDateCreate

StopType = Literal["pickup", "dropoff"]

# Donations and referrals that are finished don't go back in the queue.
CLOSED_DONATION_STATUSES = {
    DonationStatus.COMPLETED.value,
    DonationStatus.CANCELLED.value,
}
CLOSED_REFERRAL_STATUSES = {
    ReferralStatus.COMPLETED.value,
    ReferralStatus.DECLINED.value,
}
# Donated items that won't be collected.
UNCOLLECTED_FURNITURE_STATUSES = {
    FurnitureStatus.REJECTED.value,
    FurnitureStatus.CLOSED.value,
}


class SchedulingError(Exception):
    """A request the API should refuse, with the HTTP status to use."""

    def __init__(self, status_code: int, detail: str):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


def _not_found(what: str) -> SchedulingError:
    return SchedulingError(404, f"{what} not found")


@dataclass
class StopRecord:
    """A stop as the API returns it (see schemas.ScheduleStop)."""

    id: str
    request_id: str
    donor_name: str
    type: StopType
    items: list[dict]
    date: date | None
    route_id: str | None
    route_number: int | None
    moved_from: date | None


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _start_of(day: date) -> datetime:
    return datetime.combine(day, time.min)


def _day_of(value: datetime | None) -> date | None:
    return value.date() if value else None


def _stop_day(stop: Pickup | Dropoff) -> date | None:
    """scheduled_date, or the route's date when that's unset."""
    return _day_of(stop.scheduled_date) or (
        _day_of(stop.route.date) if stop.route else None
    )


def _dated_between(model, start: date, end: date):
    """SQL filter: the stop's day is in start..end (inclusive). Needs Route joined."""
    lo, hi = _start_of(start), _start_of(end + timedelta(days=1))
    return or_(
        and_(model.scheduled_date >= lo, model.scheduled_date < hi),
        and_(model.scheduled_date.is_(None), Route.date >= lo, Route.date < hi),
    )


def _request_id(prefix: str, record_id: str) -> str:
    """A short, readable request ID, e.g. "DR-1A2B3C4D"."""
    return f"{prefix}-{record_id[:8].upper()}"


def _full_name(person) -> str:
    return f"{person.first_name} {person.last_name}".strip() if person else ""


def _items(names: list[str]) -> list[dict]:
    """[{"name", "quantity"}] in first-seen order."""
    return [{"name": n, "quantity": q} for n, q in Counter(names).items()]


async def _route_numbers(db: AsyncSession, routes: list[Route]) -> dict[str, int]:
    """
    "Route 1", "Route 2", … per day: routes on the same day numbered by
    creation order (then id, so ties are stable).
    """
    days = {r.date.date() for r in routes if r is not None}
    if not days:
        return {}
    result = await db.execute(
        select(Route).where(
            Route.date >= _start_of(min(days)),
            Route.date < _start_of(max(days) + timedelta(days=1)),
        )
    )
    by_day: dict[date, list[Route]] = defaultdict(list)
    for route in result.scalars().all():
        by_day[route.date.date()].append(route)
    numbers = {}
    for day_routes in by_day.values():
        day_routes.sort(key=lambda r: (r.created_at or datetime.min, r.id))
        for index, route in enumerate(day_routes, start=1):
            numbers[route.id] = index
    return numbers


# ---------------------------------------------------------------------------
# Loading
# ---------------------------------------------------------------------------

_PICKUP_OPTIONS = (
    selectinload(Pickup.route),
    selectinload(Pickup.donation).selectinload(Donation.donor),
    selectinload(Pickup.donation).selectinload(Donation.furniture_items),
)
_DROPOFF_OPTIONS = (
    selectinload(Dropoff.route),
    selectinload(Dropoff.referral).selectinload(Referral.client),
    selectinload(Dropoff.referral_item),
)


def _is_pending_dropoff(dropoff: Dropoff) -> bool:
    """On the board: linked to a referral item that hasn't been delivered."""
    return (
        dropoff.referral_id is not None
        and dropoff.referral_item is not None
        and dropoff.referral_item.status == ReferralItemStatus.SCHEDULED.value
    )


async def _pickups_between(db: AsyncSession, start: date, end: date) -> list[Pickup]:
    result = await db.execute(
        select(Pickup)
        .outerjoin(Route, Pickup.route_id == Route.id)
        .where(Pickup.donation_id.is_not(None), _dated_between(Pickup, start, end))
        .options(*_PICKUP_OPTIONS)
    )
    return list(result.scalars().unique().all())


async def _dropoffs_between(
    db: AsyncSession, start: date, end: date, referral_id: str | None = None
) -> list[Dropoff]:
    query = (
        select(Dropoff)
        .outerjoin(Route, Dropoff.route_id == Route.id)
        .where(_dated_between(Dropoff, start, end))
        .options(*_DROPOFF_OPTIONS)
    )
    if referral_id:
        query = query.where(Dropoff.referral_id == referral_id)
    result = await db.execute(query)
    return [d for d in result.scalars().unique().all() if _is_pending_dropoff(d)]


async def _queued_referral_items(
    db: AsyncSession, referral_id: str | None = None
) -> dict[str, list[ReferralItem]]:
    """Approved items with no drop-off yet, by referral."""
    query = (
        select(ReferralItem)
        .join(Referral, ReferralItem.referral_id == Referral.id)
        .where(
            ReferralItem.status == ReferralItemStatus.APPROVED.value,
            Referral.status.not_in(CLOSED_REFERRAL_STATUSES),
        )
        .options(
            selectinload(ReferralItem.dropoff),
            selectinload(ReferralItem.referral).selectinload(Referral.client),
        )
        .order_by(ReferralItem.referral_id, ReferralItem.position)
    )
    if referral_id:
        query = query.where(ReferralItem.referral_id == referral_id)
    result = await db.execute(query)
    grouped: dict[str, list[ReferralItem]] = defaultdict(list)
    for item in result.scalars().all():
        if item.dropoff is None:
            grouped[item.referral_id].append(item)
    return grouped


# ---------------------------------------------------------------------------
# Building stops
# ---------------------------------------------------------------------------


def _pickup_stop(pickup: Pickup, numbers: dict[str, int]) -> StopRecord:
    donation = pickup.donation
    names = [
        f.name
        for f in (donation.furniture_items if donation else [])
        if f.status not in UNCOLLECTED_FURNITURE_STATUSES
    ]
    return StopRecord(
        id=f"pickup:{pickup.id}",
        request_id=_request_id("DR", pickup.donation_id),
        donor_name=_full_name(donation.donor if donation else None),
        type="pickup",
        items=_items(names),
        date=_stop_day(pickup),
        route_id=pickup.route_id,
        route_number=numbers.get(pickup.route_id) if pickup.route_id else None,
        moved_from=pickup.moved_from,
    )


def _dropoff_stop(
    referral: Referral,
    day: date,
    dropoffs: list[Dropoff],
    numbers: dict[str, int],
) -> StopRecord:
    dropoffs = sorted(dropoffs, key=lambda d: (d.created_at or datetime.min, d.id))
    route_id = next((d.route_id for d in dropoffs if d.route_id), None)
    moved_from = (
        None
        if route_id
        else next((d.moved_from for d in dropoffs if d.moved_from), None)
    )
    return StopRecord(
        id=f"dropoff:{referral.id}:{day.isoformat()}",
        request_id=_request_id("RF", referral.id),
        donor_name=_full_name(referral.client),
        type="dropoff",
        items=_items([d.referral_item.name for d in dropoffs]),
        date=day,
        route_id=route_id,
        route_number=numbers.get(route_id) if route_id else None,
        moved_from=moved_from,
    )


def _queued_dropoff_stop(referral: Referral, items: list[ReferralItem]) -> StopRecord:
    return StopRecord(
        id=f"dropoff:{referral.id}",
        request_id=_request_id("RF", referral.id),
        donor_name=_full_name(referral.client),
        type="dropoff",
        items=_items([item.name for item in items]),
        date=None,
        route_id=None,
        route_number=None,
        moved_from=None,
    )


def _group_dropoffs(
    dropoffs: list[Dropoff],
) -> dict[tuple[str, date], list[Dropoff]]:
    groups: dict[tuple[str, date], list[Dropoff]] = defaultdict(list)
    for dropoff in dropoffs:
        groups[(dropoff.referral_id, _stop_day(dropoff))].append(dropoff)
    return groups


async def _dated_stops(db: AsyncSession, start: date, end: date) -> list[StopRecord]:
    pickups = await _pickups_between(db, start, end)
    groups = _group_dropoffs(await _dropoffs_between(db, start, end))
    numbers = await _route_numbers(
        db,
        [p.route for p in pickups if p.route]
        + [d.route for group in groups.values() for d in group if d.route],
    )
    stops = [_pickup_stop(p, numbers) for p in pickups]
    stops += [
        _dropoff_stop(group[0].referral, day, group, numbers)
        for (_, day), group in groups.items()
    ]
    return sorted(stops, key=lambda s: (s.date, s.type, s.donor_name, s.id))


# ---------------------------------------------------------------------------
# Reading
# ---------------------------------------------------------------------------


async def list_week_stops(db: AsyncSession, week_start: date) -> list[StopRecord]:
    """Stops dated in the 7 days from week_start."""
    return await _dated_stops(db, week_start, week_start + timedelta(days=6))


async def list_unscheduled_stops(
    db: AsyncSession, stop_type: StopType | None = None, search: str | None = None
) -> list[StopRecord]:
    """The To Schedule queue. Search matches the donor or client name, or request ID."""
    stops: list[StopRecord] = []
    if stop_type in (None, "pickup"):
        result = await db.execute(
            select(Pickup)
            .join(Donation, Pickup.donation_id == Donation.id)
            .where(
                Pickup.scheduled_date.is_(None),
                Pickup.route_id.is_(None),
                or_(
                    Donation.status.is_(None),
                    Donation.status.not_in(CLOSED_DONATION_STATUSES),
                ),
            )
            .options(*_PICKUP_OPTIONS)
            .order_by(Pickup.created_at, Pickup.id)
        )
        stops += [_pickup_stop(p, {}) for p in result.scalars().all()]
    if stop_type in (None, "dropoff"):
        queued = await _queued_referral_items(db)
        stops += [
            _queued_dropoff_stop(items[0].referral, items) for items in queued.values()
        ]

    query = (search or "").strip().lower()
    if query:
        stops = [
            s
            for s in stops
            if query in s.donor_name.lower()
            or query in s.request_id.lower()
            or query in s.id.lower()
        ]
    return stops


async def month_summary(db: AsyncSession, month: str) -> list[dict]:
    """Pickup and dropoff stop counts for every day of a month ("yyyy-mm")."""
    try:
        first = datetime.strptime(f"{month}-01", "%Y-%m-%d").date()
    except ValueError as e:
        raise SchedulingError(400, "month must be yyyy-mm") from e
    next_month = (first + timedelta(days=32)).replace(day=1)
    last = next_month - timedelta(days=1)

    pickups = Counter(_stop_day(p) for p in await _pickups_between(db, first, last))
    dropoffs = Counter(
        day for (_, day) in _group_dropoffs(await _dropoffs_between(db, first, last))
    )
    days = (first + timedelta(days=n) for n in range((last - first).days + 1))
    return [
        {"date": day, "pickups": pickups[day], "dropoffs": dropoffs[day]}
        for day in days
    ]


# ---------------------------------------------------------------------------
# Scheduling, moving and unscheduling a stop
# ---------------------------------------------------------------------------


async def _blocking(db: AsyncSession, day: date) -> BlockedDate | None:
    result = await db.execute(
        select(BlockedDate).where(
            BlockedDate.start_date <= day, BlockedDate.end_date >= day
        )
    )
    return result.scalars().first()


def _parse_stop_id(stop_id: str) -> tuple[StopType, str, date | None]:
    parts = stop_id.split(":")
    try:
        if parts[0] == "pickup" and len(parts) == 2 and parts[1]:
            return "pickup", parts[1], None
        if parts[0] == "dropoff" and len(parts) == 2 and parts[1]:
            return "dropoff", parts[1], None
        if parts[0] == "dropoff" and len(parts) == 3 and parts[1]:
            return "dropoff", parts[1], date.fromisoformat(parts[2])
    except ValueError:
        pass
    raise _not_found("Stop")


def _move_off_route(stop: Pickup | Dropoff, day: date) -> None:
    """Put a stop on another day: clears its route, remembering the old day."""
    old_day = _stop_day(stop)
    if old_day == day:
        return
    if stop.route_id and old_day:
        stop.moved_from = old_day
    stop.route = None
    stop.route_id = None
    stop.scheduled_date = _start_of(day)


def _unschedule_pickup(pickup: Pickup) -> None:
    pickup.scheduled_date = None
    pickup.route = None
    pickup.route_id = None
    pickup.moved_from = None
    # The donor was told a date that no longer holds.
    pickup.confirmed_at = None


async def _release_dropoff(db: AsyncSession, dropoff: Dropoff) -> None:
    """Back to the queue: the drop-off goes and its item is approved again."""
    dropoff.referral_item.status = ReferralItemStatus.APPROVED.value
    await db.delete(dropoff)


async def _set_pickup_date(
    db: AsyncSession, pickup_id: str, day: date | None
) -> StopRecord:
    result = await db.execute(
        select(Pickup)
        .where(Pickup.id == pickup_id, Pickup.donation_id.is_not(None))
        .options(*_PICKUP_OPTIONS)
    )
    pickup = result.scalar_one_or_none()
    if pickup is None:
        raise _not_found("Stop")

    if day is None:
        _unschedule_pickup(pickup)
    elif day != _stop_day(pickup):
        _move_off_route(pickup, day)
        # A new date needs confirming with the donor again.
        pickup.confirmed_at = None
    await db.commit()

    result = await db.execute(
        select(Pickup)
        .where(Pickup.id == pickup_id)
        .options(*_PICKUP_OPTIONS)
        .execution_options(populate_existing=True)
    )
    pickup = result.scalar_one()
    numbers = await _route_numbers(db, [pickup.route] if pickup.route else [])
    return _pickup_stop(pickup, numbers)


async def _referral_stop(
    db: AsyncSession, referral_id: str, day: date | None
) -> StopRecord | None:
    """The referral's stop on `day`, or its queue stop when day is None."""
    if day is None:
        queued = await _queued_referral_items(db, referral_id)
        items = queued.get(referral_id)
        return _queued_dropoff_stop(items[0].referral, items) if items else None
    dropoffs = await _dropoffs_between(db, day, day, referral_id)
    if not dropoffs:
        return None
    numbers = await _route_numbers(db, [d.route for d in dropoffs if d.route])
    return _dropoff_stop(dropoffs[0].referral, day, dropoffs, numbers)


async def _set_dropoff_date(
    db: AsyncSession, referral_id: str, from_day: date | None, day: date | None
) -> StopRecord:
    if from_day is None:
        # A queue stop: the referral's approved items without a drop-off.
        items = (await _queued_referral_items(db, referral_id)).get(referral_id)
        if not items:
            raise _not_found("Stop")
        if day is not None:
            for item in items:
                db.add(
                    Dropoff(
                        referral_id=referral_id,
                        referral_item_id=item.id,
                        scheduled_date=_start_of(day),
                    )
                )
                item.status = ReferralItemStatus.SCHEDULED.value
    else:
        dropoffs = await _dropoffs_between(db, from_day, from_day, referral_id)
        if not dropoffs:
            raise _not_found("Stop")
        for dropoff in dropoffs:
            if day is None:
                await _release_dropoff(db, dropoff)
            else:
                _move_off_route(dropoff, day)
    await db.commit()
    db.expire_all()

    stop = await _referral_stop(db, referral_id, day)
    if stop is None:  # e.g. unscheduled while every item was then delivered
        raise _not_found("Stop")
    return stop


async def set_stop_date(db: AsyncSession, stop_id: str, day: date | None) -> StopRecord:
    """
    Schedule (from the queue), move (to another day; clears the route and
    sets moved_from if it had one) or unschedule (day None) a stop. Blocked
    days are refused with 409. Returns the stop as it is now; a dropoff's id
    changes with its day.
    """
    stop_type, record_id, from_day = _parse_stop_id(stop_id)
    if day is not None and await _blocking(db, day):
        raise SchedulingError(409, "That day is blocked")
    if stop_type == "pickup":
        return await _set_pickup_date(db, record_id, day)
    return await _set_dropoff_date(db, record_id, from_day, day)


# ---------------------------------------------------------------------------
# Blocked dates
# ---------------------------------------------------------------------------


async def list_blocked_dates(db: AsyncSession) -> list[BlockedDate]:
    result = await db.execute(
        select(BlockedDate).order_by(BlockedDate.start_date, BlockedDate.id)
    )
    return list(result.scalars().all())


async def get_blocked_date(db: AsyncSession, block_id: str) -> BlockedDate:
    result = await db.execute(select(BlockedDate).where(BlockedDate.id == block_id))
    block = result.scalar_one_or_none()
    if block is None:
        raise _not_found("Blocked date")
    return block


async def _check_block(
    db: AsyncSession, payload: BlockedDateCreate, ignore_id: str | None = None
) -> None:
    if payload.end_date < payload.start_date:
        raise SchedulingError(400, "End date can't be before start date")
    query = select(BlockedDate.id).where(
        BlockedDate.start_date <= payload.end_date,
        BlockedDate.end_date >= payload.start_date,
    )
    if ignore_id:
        query = query.where(BlockedDate.id != ignore_id)
    if (await db.execute(query)).first():
        raise SchedulingError(409, "These dates overlap a day that's already blocked")


async def _unschedule_between(db: AsyncSession, start: date, end: date) -> None:
    """Blocking days sends their stops back to the queue, off their routes."""
    for pickup in await _pickups_between(db, start, end):
        _unschedule_pickup(pickup)
    for dropoff in await _dropoffs_between(db, start, end):
        await _release_dropoff(db, dropoff)


async def create_blocked_date(
    db: AsyncSession, payload: BlockedDateCreate
) -> BlockedDate:
    await _check_block(db, payload)
    block = BlockedDate(**payload.model_dump())
    db.add(block)
    await _unschedule_between(db, payload.start_date, payload.end_date)
    await db.commit()
    await db.refresh(block)
    return block


async def update_blocked_date(
    db: AsyncSession, block: BlockedDate, payload: BlockedDateCreate
) -> BlockedDate:
    await _check_block(db, payload, ignore_id=block.id)
    for key, value in payload.model_dump().items():
        setattr(block, key, value)
    await _unschedule_between(db, payload.start_date, payload.end_date)
    await db.commit()
    await db.refresh(block)
    return block


async def delete_blocked_date(db: AsyncSession, block: BlockedDate) -> None:
    await db.delete(block)
    await db.commit()
