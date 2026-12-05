"""Scheduling REST API: the admin Scheduling board. Staff only."""

from datetime import date
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models import BlockedDate
from ..roles import require_staff
from ..schemas import BlockedDate as BlockedDateSchema
from ..schemas import (
    BlockedDateCreate,
    BlockedDateUpdate,
    ScheduleDaySummary,
    ScheduleStop,
    StopDateUpdate,
)
from ..services import scheduling_service
from ..services.scheduling import SchedulingError

router = APIRouter(dependencies=[Depends(require_staff)])


def _http_error(error: SchedulingError) -> HTTPException:
    return HTTPException(status_code=error.status_code, detail=error.detail)


@router.get("/stops", response_model=list[ScheduleStop])
async def list_week_stops(week_start: date, db: AsyncSession = Depends(get_db)):
    """Pickups and dropoffs dated in the 7 days from week_start, as one list."""
    return await scheduling_service.list_week_stops(db, week_start)


@router.get("/stops/unscheduled", response_model=list[ScheduleStop])
async def list_unscheduled_stops(
    type: Optional[Literal["pickup", "dropoff"]] = None,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    """The To Schedule queue. Search matches donor or client name, or request ID."""
    return await scheduling_service.list_unscheduled_stops(db, type, search)


@router.patch("/stops/{stop_id}", response_model=ScheduleStop)
async def update_stop_date(
    stop_id: str, payload: StopDateUpdate, db: AsyncSession = Depends(get_db)
):
    """Schedule, move (clears the route) or unschedule (date null) a stop."""
    try:
        return await scheduling_service.set_stop_date(db, stop_id, payload.date)
    except SchedulingError as e:
        raise _http_error(e)


@router.get("/summary", response_model=list[ScheduleDaySummary])
async def month_summary(
    month: str = Query(pattern=r"^\d{4}-\d{2}$"),
    db: AsyncSession = Depends(get_db),
):
    """Pickup and dropoff counts for every day of a month ("yyyy-mm")."""
    try:
        return await scheduling_service.month_summary(db, month)
    except SchedulingError as e:
        raise _http_error(e)


async def get_blocked_date_or_404(
    block_id: str, db: AsyncSession = Depends(get_db)
) -> BlockedDate:
    try:
        return await scheduling_service.get_blocked_date(db, block_id)
    except SchedulingError as e:
        raise _http_error(e)


@router.get("/blocked-dates", response_model=list[BlockedDateSchema])
async def list_blocked_dates(db: AsyncSession = Depends(get_db)):
    return await scheduling_service.list_blocked_dates(db)


@router.post(
    "/blocked-dates",
    response_model=BlockedDateSchema,
    status_code=status.HTTP_201_CREATED,
)
async def create_blocked_date(
    payload: BlockedDateCreate, db: AsyncSession = Depends(get_db)
):
    """Block days. Stops on them go back to the To Schedule queue."""
    try:
        return await scheduling_service.create_blocked_date(db, payload)
    except SchedulingError as e:
        raise _http_error(e)


@router.put("/blocked-dates/{block_id}", response_model=BlockedDateSchema)
async def update_blocked_date(
    payload: BlockedDateUpdate,
    block: BlockedDate = Depends(get_blocked_date_or_404),
    db: AsyncSession = Depends(get_db),
):
    try:
        return await scheduling_service.update_blocked_date(db, block, payload)
    except SchedulingError as e:
        raise _http_error(e)


@router.delete("/blocked-dates/{block_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_blocked_date(
    block: BlockedDate = Depends(get_blocked_date_or_404),
    db: AsyncSession = Depends(get_db),
):
    await scheduling_service.delete_blocked_date(db, block)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
