"""scheduling

Revision ID: 20261205_scheduling
Revises: 20261126_nullable_agent_agency
Create Date: 2026-12-05

Data for the admin Scheduling page (HAFB-153):

- dropoffs.route_id becomes nullable and dropoffs gets scheduled_date, so a
  drop-off can be put on a day before dispatch assigns it to a route (pickups
  already work this way).
- pickups.moved_from and dropoffs.moved_from: the day a stop was on when it
  was moved off its route to another day ("Moved from Mon • needs a route").
- blocked_dates: days the team can't run routes. RLS on, like every table.

Downgrade drops the new columns and table. It stops with the drop-off ids if
any drop-off has no route, since there's no route to give them; assign or
delete those drop-offs, then rerun.
"""

import sqlalchemy as sa
from alembic import op

revision = "20261205_scheduling"
down_revision = "20261126_nullable_agent_agency"
branch_labels = None
depends_on = None


def upgrade():
    op.alter_column(
        "dropoffs", "route_id", existing_type=sa.String(length=36), nullable=True
    )
    op.add_column("dropoffs", sa.Column("scheduled_date", sa.DateTime(), nullable=True))
    op.add_column("dropoffs", sa.Column("moved_from", sa.Date(), nullable=True))
    op.add_column("pickups", sa.Column("moved_from", sa.Date(), nullable=True))

    op.create_table(
        "blocked_dates",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("start_date", sa.Date(), nullable=False),
        sa.Column("end_date", sa.Date(), nullable=False),
        sa.Column("reason", sa.String(length=30), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=True),
        sa.Column("updated_at", sa.DateTime(), nullable=True),
        sa.CheckConstraint(
            "end_date >= start_date", name="ck_blocked_dates_end_after_start"
        ),
    )
    op.execute('ALTER TABLE public."blocked_dates" ENABLE ROW LEVEL SECURITY')


def downgrade():
    unrouted = (
        op.get_bind()
        .execute(sa.text("SELECT id FROM dropoffs WHERE route_id IS NULL ORDER BY id"))
        .scalars()
        .all()
    )
    if unrouted:
        raise RuntimeError(
            "dropoffs.route_id can't be made NOT NULL while drop-offs have no "
            f"route. Assign a route or delete them first: {', '.join(unrouted)}"
        )

    op.drop_table("blocked_dates")
    op.drop_column("pickups", "moved_from")
    op.drop_column("dropoffs", "moved_from")
    op.drop_column("dropoffs", "scheduled_date")
    op.alter_column(
        "dropoffs", "route_id", existing_type=sa.String(length=36), nullable=False
    )
