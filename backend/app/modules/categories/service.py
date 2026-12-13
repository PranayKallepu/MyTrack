import uuid

from sqlalchemy.orm import Session

from app.core.errors import Conflict, InvalidMove, NotFound
from app.core.ordering import check_full_order
from app.modules.categories import repository
from app.modules.categories.models import Category
from app.modules.categories.schemas import CategoryTree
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
    return repository.list_in_scope(db, project_id)


def list_with_progress(db: Session, project_id: uuid.UUID) -> list[tuple[Category, Progress]]:
    projects_service.get_project(db, project_id)
    progress = progress_service.project_progress(db, project_id)
    return [(c, progress.category(c.id)) for c in repository.list_in_scope(db, project_id)]


def create_defaults(db: Session, project_id: uuid.UUID) -> list[Category]:
    """Adds Work, Bugs, Learning. Does not commit: the caller's transaction also holds
    the new project, so a project never exists without its defaults."""
    return [
        repository.add(db, Category(project_id=project_id, name=name, position=index))
        for index, name in enumerate(DEFAULT_CATEGORIES)
    ]


def _ensure_name_free(
    db: Session, project_id: uuid.UUID | None, name: str, exclude_id: uuid.UUID | None = None
) -> None:
    if repository.name_taken(db, project_id, name, exclude_id):
        where = "in this project" if project_id else "among your standalone categories"
        raise Conflict(
            f'A category called "{name}" already exists {where}.',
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
    categories = repository.list_in_scope(db, project_id)
    check_full_order([c.id for c in categories], ids)
    by_id = {c.id: c for c in categories}
    for position, category_id in enumerate(ids):
        by_id[category_id].position = position
    db.commit()


def list_standalone_with_progress(db: Session) -> list[tuple[Category, Progress]]:
    categories = repository.list_in_scope(db, None)
    progress = progress_service.categories_progress(db, [c.id for c in categories])
    return [(c, progress[c.id]) for c in categories]


def create_standalone(db: Session, name: str) -> Category:
    _ensure_name_free(db, None, name)
    category = Category(project_id=None, name=name, position=repository.next_position(db, None))
    repository.add(db, category)
    db.commit()
    return category


def reorder_standalone(db: Session, ids: list[uuid.UUID]) -> None:
    categories = repository.list_in_scope(db, None)
    check_full_order([c.id for c in categories], ids)
    by_id = {c.id: c for c in categories}
    for position, category_id in enumerate(ids):
        by_id[category_id].position = position
    db.commit()


def get_tree(db: Session, category_id: uuid.UUID) -> CategoryTree:
    category = get_category(db, category_id)
    progress = progress_service.category_tree_progress(db, category.id)
    (node,) = projects_service.build_category_nodes(db, [category], progress)
    return CategoryTree(**node.model_dump(), project_id=category.project_id)


def move_category(db: Session, category_id: uuid.UUID, project_id: uuid.UUID | None) -> Category:
    """Moves a category into a project (as its last tab) or out of its project (D15)."""
    category = get_category(db, category_id)
    if project_id == category.project_id:
        return category
    if project_id is not None and projects_service.get_project(db, project_id).status == "archived":
        raise InvalidMove(
            "Archived projects cannot receive categories. Restore the project first.",
            details=[{"field": "project_id", "issue": "project is archived"}],
        )
    _ensure_name_free(db, project_id, category.name)
    category.project_id = project_id
    category.position = repository.next_position(db, project_id)
    db.commit()
    return category
