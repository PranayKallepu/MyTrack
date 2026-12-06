import uuid

from sqlalchemy.orm import Session

from app.core.errors import Conflict, NotFound
from app.core.ordering import check_full_order
from app.modules.categories import repository
from app.modules.categories.models import Category
from app.modules.progress import service as progress_service
from app.modules.progress.schemas import Progress
from app.modules.projects import service as projects_service

DEFAULT_CATEGORIES = ("Work", "Bugs", "Learning")


def get_category(db: Session, category_id: uuid.UUID) -> Category:
    category = repository.get(db, category_id)
    if category is None:
        raise NotFound("This category no longer exists.")
    return category


def get_categories(db: Session, category_ids: list[uuid.UUID]) -> list[Category]:
    return repository.get_many(db, category_ids)


def list_categories(db: Session, project_id: uuid.UUID) -> list[Category]:
    return repository.list_for_project(db, project_id)


def list_with_progress(db: Session, project_id: uuid.UUID) -> list[tuple[Category, Progress]]:
    projects_service.get_project(db, project_id)
    progress = progress_service.project_progress(db, project_id)
    return [(c, progress.category(c.id)) for c in repository.list_for_project(db, project_id)]


def create_defaults(db: Session, project_id: uuid.UUID) -> list[Category]:
    """Adds Work, Bugs, Learning. Does not commit: the caller's transaction also holds
    the new project, so a project never exists without its defaults."""
    return [
        repository.add(db, Category(project_id=project_id, name=name, position=index))
        for index, name in enumerate(DEFAULT_CATEGORIES)
    ]


def _ensure_name_free(
    db: Session, project_id: uuid.UUID, name: str, exclude_id: uuid.UUID | None = None
) -> None:
    if repository.name_taken(db, project_id, name, exclude_id):
        raise Conflict(
            f'A category called "{name}" already exists in this project.',
            code="category_name_taken",
            details=[{"field": "name", "issue": "duplicate"}],
        )


def create_category(db: Session, project_id: uuid.UUID, name: str) -> Category:
    projects_service.get_project(db, project_id)
    _ensure_name_free(db, project_id, name)
    category = Category(
        project_id=project_id, name=name, position=repository.next_position(db, project_id)
    )
    repository.add(db, category)
    db.commit()
    return category


def rename_category(db: Session, category_id: uuid.UUID, name: str | None) -> Category:
    category = get_category(db, category_id)
    if name is not None and name != category.name:
        _ensure_name_free(db, category.project_id, name, exclude_id=category.id)
        category.name = name
        db.commit()
    return category


def delete_category(db: Session, category_id: uuid.UUID) -> None:
    repository.delete(db, get_category(db, category_id))
    db.commit()


def reorder_categories(db: Session, project_id: uuid.UUID, ids: list[uuid.UUID]) -> None:
    projects_service.get_project(db, project_id)
    categories = repository.list_for_project(db, project_id)
    check_full_order([c.id for c in categories], ids)
    by_id = {c.id: c for c in categories}
    for position, category_id in enumerate(ids):
        by_id[category_id].position = position
    db.commit()
