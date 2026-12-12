"""Add application module registry metadata and PostgreSQL row-level security.

Revision ID: 0003_app_modules
Revises: 0002_identity_authz
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0003_app_modules"
down_revision: Union[str, None] = "0002_identity_authz"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "application_modules",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("application_id", sa.String(length=36), nullable=False),
        sa.Column("module_key", sa.String(length=100), nullable=False),
        sa.Column("display_name", sa.String(length=160), nullable=False),
        sa.Column("is_enabled", sa.Boolean(), server_default=sa.true(), nullable=False),
        sa.Column("config_json", sa.JSON(), server_default="{}", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(
            ["application_id"], ["applications.id"], ondelete="CASCADE",
            name="fk_application_modules_application_id_applications",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_application_modules"),
        sa.UniqueConstraint("application_id", "module_key", name="uq_application_module_key"),
    )
    op.create_index("ix_application_modules_application_id", "application_modules", ["application_id"])

    if op.get_bind().dialect.name == "postgresql":
        op.execute("ALTER TABLE application_modules ENABLE ROW LEVEL SECURITY")
        op.execute("ALTER TABLE application_modules FORCE ROW LEVEL SECURITY")
        op.execute(
            """
            CREATE POLICY application_modules_app_scope
            ON application_modules
            USING (application_id = current_setting('app.current_application_id', true))
            WITH CHECK (application_id = current_setting('app.current_application_id', true))
            """
        )


def downgrade() -> None:
    if op.get_bind().dialect.name == "postgresql":
        op.execute("DROP POLICY IF EXISTS application_modules_app_scope ON application_modules")
        op.execute("ALTER TABLE application_modules NO FORCE ROW LEVEL SECURITY")
        op.execute("ALTER TABLE application_modules DISABLE ROW LEVEL SECURITY")
    op.drop_index("ix_application_modules_application_id", table_name="application_modules")
    op.drop_table("application_modules")
