"""admin_role

Revision ID: 20261205_admin_role
Revises: 20261126_nullable_agent_agency
Create Date: 2026-12-05

Add admins.role ("admin" | "superadmin", app-enforced), defaulting existing
rows to "admin" so Change Role in Manage Admins has somewhere to persist to.
"""

import sqlalchemy as sa
from alembic import op

revision = "20261205_admin_role"
down_revision = "20261126_nullable_agent_agency"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "admins",
        sa.Column(
            "role", sa.String(length=20), nullable=False, server_default="admin"
        ),
    )


def downgrade():
    op.drop_column("admins", "role")
