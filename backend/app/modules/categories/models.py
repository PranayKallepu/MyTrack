import uuid

from sqlalchemy import ForeignKey, Index, Integer, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import TimestampedBase


class Category(TimestampedBase):
    __tablename__ = "categories"
    __table_args__ = (
        # Two partial indexes: a plain UNIQUE treats NULL project_ids as distinct (document 3).
        Index(
            "uq_categories_project_id_name",
            "project_id",
            "name",
            unique=True,
            postgresql_where=text("project_id IS NOT NULL"),
        ),
        Index(
            "uq_categories_name_standalone",
            "name",
            unique=True,
            postgresql_where=text("project_id IS NULL"),
        ),
        Index("ix_categories_project_id_position", "project_id", "position"),
    )

    # Null means a standalone category that belongs to no project.
    project_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), nullable=True
    )
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    position: Mapped[int] = mapped_column(Integer, nullable=False)
