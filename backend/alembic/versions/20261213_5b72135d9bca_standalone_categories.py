"""standalone categories

Revision ID: 5b72135d9bca
Revises: 605cf79fd08a
Create Date: 2026-12-13 12:00:25.361427

categories.project_id becomes optional (null = standalone category, document 3). PostgreSQL
treats NULLs as distinct in a plain UNIQUE constraint, so the (project_id, name) constraint is
replaced by two partial unique indexes. Existing rows all have a project and are unaffected.
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "5b72135d9bca"
down_revision: str | Sequence[str] | None = "605cf79fd08a"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.drop_constraint("uq_categories_project_id_name", "categories", type_="unique")
    op.alter_column("categories", "project_id", existing_type=sa.Uuid(), nullable=True)
    op.create_index(
        "uq_categories_project_id_name",
        "categories",
        ["project_id", "name"],
        unique=True,
        postgresql_where=sa.text("project_id IS NOT NULL"),
    )
    op.create_index(
        "uq_categories_name_standalone",
        "categories",
        ["name"],
        unique=True,
        postgresql_where=sa.text("project_id IS NULL"),
    )


def downgrade() -> None:
    """Downgrade schema. Refuses while standalone categories exist, so no data is deleted."""
    standalone = op.get_bind().execute(
        sa.text("SELECT count(*) FROM categories WHERE project_id IS NULL")
    )
    if standalone.scalar_one():
        raise RuntimeError(
            "Cannot downgrade: standalone categories exist. Move or delete them first."
        )
    op.drop_index("uq_categories_name_standalone", table_name="categories")
    op.drop_index("uq_categories_project_id_name", table_name="categories")
    op.alter_column("categories", "project_id", existing_type=sa.Uuid(), nullable=False)
    op.create_unique_constraint(
        "uq_categories_project_id_name", "categories", ["project_id", "name"]
    )
