import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modules.categories.models import Category


def list_for_project(db: Session, project_id: uuid.UUID) -> list[Category]:
    query = (
        select(Category)
        .where(Category.project_id == project_id)
        .order_by(Category.position, Category.created_at)
    )
    return list(db.scalars(query))


def get(db: Session, category_id: uuid.UUID) -> Category | None:
    return db.get(Category, category_id)


def get_many(db: Session, category_ids: list[uuid.UUID]) -> list[Category]:
    if not category_ids:
        return []
    return list(db.scalars(select(Category).where(Category.id.in_(category_ids))))


def name_taken(
    db: Session, project_id: uuid.UUID, name: str, exclude_id: uuid.UUID | None = None
) -> bool:
    query = select(Category.id).where(
        Category.project_id == project_id, func.lower(Category.name) == name.lower()
    )
    if exclude_id is not None:
        query = query.where(Category.id != exclude_id)
    return db.scalar(query.limit(1)) is not None


def next_position(db: Session, project_id: uuid.UUID) -> int:
    current = db.scalar(
        select(func.max(Category.position)).where(Category.project_id == project_id)
    )
    return 0 if current is None else current + 1


def add(db: Session, category: Category) -> Category:
    db.add(category)
    db.flush()
    return category


def delete(db: Session, category: Category) -> None:
    db.delete(category)
    db.flush()
