import uuid
from datetime import date

from sqlalchemy import ColumnElement, func, select
from sqlalchemy.orm import Session

from app.modules.tasks.models import Task


def get(db: Session, task_id: uuid.UUID) -> Task | None:
    return db.get(Task, task_id)


def _parent_filter(category_id: uuid.UUID, section_id: uuid.UUID | None) -> ColumnElement[bool]:
    if section_id is None:
        return (Task.category_id == category_id) & Task.section_id.is_(None)
    return Task.section_id == section_id


def siblings(db: Session, category_id: uuid.UUID, section_id: uuid.UUID | None) -> list[Task]:
    """Tasks of one parent (direct category tasks, or one section's tasks), in order."""
    query = (
        select(Task)
        .where(_parent_filter(category_id, section_id))
        .order_by(Task.position, Task.created_at)
    )
    return list(db.scalars(query))


def next_position(db: Session, category_id: uuid.UUID, section_id: uuid.UUID | None) -> int:
    current = db.scalar(
        select(func.max(Task.position)).where(_parent_filter(category_id, section_id))
    )
    return 0 if current is None else current + 1


def for_categories(db: Session, category_ids: list[uuid.UUID]) -> list[Task]:
    if not category_ids:
        return []
    query = (
        select(Task)
        .where(Task.category_id.in_(category_ids))
        .order_by(Task.position, Task.created_at)
    )
    return list(db.scalars(query))


def open_due_until(db: Session, until: date) -> list[Task]:
    query = (
        select(Task)
        .where(Task.status != "done", Task.due_date.is_not(None), Task.due_date <= until)
        .order_by(Task.due_date, Task.position)
    )
    return list(db.scalars(query))


def add(db: Session, task: Task) -> Task:
    db.add(task)
    db.flush()
    return task


def delete(db: Session, task: Task) -> None:
    db.delete(task)
    db.flush()
