import uuid
from datetime import UTC, date, datetime
from typing import Any

from sqlalchemy.orm import Session

from app.core.errors import InvalidMove, InvalidOrder, NotFound
from app.core.ordering import check_full_order
from app.modules.categories import service as categories_service
from app.modules.hierarchy import service as hierarchy_service
from app.modules.progress import service as progress_service
from app.modules.progress.schemas import ProgressRef
from app.modules.tasks import repository
from app.modules.tasks.models import Task


def get_task(db: Session, task_id: uuid.UUID) -> Task:
    task = repository.get(db, task_id)
    if task is None:
        raise NotFound("This task no longer exists.")
    return task


def section_belongs_to_category(db: Session, section_id: uuid.UUID, category_id: uuid.UUID) -> bool:
    """Document 3: a task's section must sit in a phase of the task's own category.
    PostgreSQL cannot enforce this across three tables, so the service does."""
    section = hierarchy_service.find_section(db, section_id)
    return section is not None and hierarchy_service.section_category_id(db, section) == category_id


def _apply_status(task: Task, status: str) -> None:
    if status == "done" and task.status != "done":
        task.completed_at = datetime.now(UTC)
    elif status != "done":
        task.completed_at = None
    task.status = status


def _new_task(category_id: uuid.UUID, section_id: uuid.UUID | None, data: dict[str, Any]) -> Task:
    task = Task(category_id=category_id, section_id=section_id)
    for key, value in data.items():
        if key != "status":
            setattr(task, key, value)
    task.status = "todo"
    _apply_status(task, data.get("status", "todo"))
    return task


def create_in_category(db: Session, category_id: uuid.UUID, data: dict[str, Any]) -> Task:
    categories_service.get_category(db, category_id)
    task = _new_task(category_id, None, data)
    task.position = repository.next_position(db, category_id, None)
    repository.add(db, task)
    db.commit()
    return task


def create_in_section(db: Session, section_id: uuid.UUID, data: dict[str, Any]) -> Task:
    section = hierarchy_service.get_section(db, section_id)
    category_id = hierarchy_service.section_category_id(db, section)
    task = _new_task(category_id, section_id, data)
    task.position = repository.next_position(db, category_id, section_id)
    repository.add(db, task)
    db.commit()
    return task


def update_task(db: Session, task_id: uuid.UUID, changes: dict[str, Any]) -> Task:
    task = get_task(db, task_id)
    for key, value in changes.items():
        if key == "status":
            _apply_status(task, value)
        else:
            setattr(task, key, value)
    db.commit()
    return task


def parent_progress(db: Session, task: Task) -> dict[str, ProgressRef | None]:
    category = categories_service.get_category(db, task.category_id)
    phase_id = None
    if task.section_id is not None:
        phase_id = hierarchy_service.get_section(db, task.section_id).phase_id
    return progress_service.task_parents_progress(
        db,
        project_id=category.project_id,
        category_id=category.id,
        phase_id=phase_id,
        section_id=task.section_id,
    )


def delete_task(db: Session, task_id: uuid.UUID) -> None:
    task = get_task(db, task_id)
    category_id, section_id = task.category_id, task.section_id
    repository.delete(db, task)
    _renumber(repository.siblings(db, category_id, section_id))
    db.commit()


def _renumber(tasks: list[Task]) -> None:
    for position, task in enumerate(tasks):
        task.position = position


def move_task(
    db: Session,
    task_id: uuid.UUID,
    category_id: uuid.UUID,
    section_id: uuid.UUID | None,
    position: int | None,
) -> Task:
    """D5: move to another category or section, only inside the same project."""
    task = get_task(db, task_id)
    source = categories_service.get_category(db, task.category_id)
    target = categories_service.get_categories(db, [category_id])
    if not target or target[0].project_id != source.project_id:
        raise InvalidMove(
            "Tasks can only move within one project, or between standalone categories.",
            details=[{"field": "category_id", "issue": "not in this project"}],
        )
    if section_id is not None and not section_belongs_to_category(db, section_id, category_id):
        raise InvalidMove(
            "The phase must belong to the target category.",
            details=[{"field": "section_id", "issue": "not in the target category"}],
        )

    old_parent = (task.category_id, task.section_id)
    task.category_id, task.section_id = category_id, section_id
    db.flush()
    if old_parent != (category_id, section_id):
        _renumber(repository.siblings(db, *old_parent))

    others = [t for t in repository.siblings(db, category_id, section_id) if t.id != task.id]
    index = len(others) if position is None else min(position, len(others))
    others.insert(index, task)
    _renumber(others)
    db.commit()
    return task


def reorder_tasks(
    db: Session, category_id: uuid.UUID, section_id: uuid.UUID | None, ids: list[uuid.UUID]
) -> None:
    categories_service.get_category(db, category_id)
    if section_id is not None:
        hierarchy_service.get_section(db, section_id)
        if not section_belongs_to_category(db, section_id, category_id):
            raise InvalidOrder(
                "The phase is not in this category.",
                details=[{"field": "section_id", "issue": "not in the category"}],
            )
    tasks = repository.siblings(db, category_id, section_id)
    check_full_order([t.id for t in tasks], ids)
    by_id = {t.id: t for t in tasks}
    for position, task_id in enumerate(ids):
        by_id[task_id].position = position
    db.commit()


def list_for_categories(db: Session, category_ids: list[uuid.UUID]) -> list[Task]:
    return repository.for_categories(db, category_ids)


def list_open_due_until(db: Session, until: date) -> list[Task]:
    return repository.open_due_until(db, until)
