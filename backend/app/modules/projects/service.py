import uuid
from typing import Any

from sqlalchemy.orm import Session

from app.core.errors import NotFound
from app.core.ordering import check_full_order
from app.modules.categories import service as categories_service
from app.modules.categories.models import Category
from app.modules.categories.schemas import CategoryNode
from app.modules.hierarchy import service as hierarchy_service
from app.modules.hierarchy.schemas import PhaseNode, SectionNode
from app.modules.progress import service as progress_service
from app.modules.progress.schemas import Progress
from app.modules.progress.service import ProjectProgress
from app.modules.projects import repository
from app.modules.projects.models import Project
from app.modules.projects.schemas import ProjectOut, ProjectTree
from app.modules.tasks import service as tasks_service
from app.modules.tasks.schemas import TaskSummary


def get_project(db: Session, project_id: uuid.UUID) -> Project:
    project = repository.get(db, project_id)
    if project is None:
        raise NotFound("This project no longer exists.")
    return project


def list_projects(db: Session, status: str | None) -> list[tuple[Project, Progress]]:
    projects = repository.list_projects(db, status)
    progress = progress_service.projects_progress(db, [p.id for p in projects])
    return [(p, progress[p.id]) for p in projects]


def create_project(db: Session, data: dict[str, Any]) -> tuple[Project, list[Category]]:
    """Project plus its 3 default categories, in one transaction (document 3)."""
    project = Project(**data, status="active", position=repository.next_position(db, "active"))
    repository.add(db, project)
    categories = categories_service.create_defaults(db, project.id)
    db.commit()
    return project, categories


def update_project(db: Session, project_id: uuid.UUID, changes: dict[str, Any]) -> Project:
    project = get_project(db, project_id)
    new_status = changes.pop("status", None)
    if new_status is not None and new_status != project.status:
        # Archiving or restoring puts the project at the end of its new list.
        project.position = repository.next_position(db, new_status)
        project.status = new_status
    for key, value in changes.items():
        setattr(project, key, value)
    db.commit()
    return project


def delete_project(db: Session, project_id: uuid.UUID) -> None:
    repository.delete(db, get_project(db, project_id))
    db.commit()


def reorder_projects(db: Session, ids: list[uuid.UUID]) -> None:
    """Reorders the sidebar, i.e. the active projects; archived ones keep their order."""
    projects = repository.list_projects(db, "active")
    check_full_order([p.id for p in projects], ids)
    by_id = {p.id: p for p in projects}
    for position, project_id in enumerate(ids):
        by_id[project_id].position = position
    db.commit()


def get_tree(db: Session, project_id: uuid.UUID) -> ProjectTree:
    project = get_project(db, project_id)
    progress = progress_service.project_progress(db, project_id)
    categories = categories_service.list_categories(db, project_id)
    return ProjectTree(
        **ProjectOut.model_validate(project).model_dump(),
        progress=progress.project,
        categories=build_category_nodes(db, categories, progress),
    )


def build_category_nodes(
    db: Session, categories: list[Category], progress: ProjectProgress
) -> list[CategoryNode]:
    """Categories with their phases, sections, tasks and progress; shared by project trees and
    standalone category trees."""
    phases = hierarchy_service.list_phases(db, [c.id for c in categories])
    sections = hierarchy_service.list_sections(db, [p.id for p in phases])
    tasks = tasks_service.list_for_categories(db, [c.id for c in categories])

    direct_tasks: dict[uuid.UUID, list[TaskSummary]] = {c.id: [] for c in categories}
    section_tasks: dict[uuid.UUID, list[TaskSummary]] = {s.id: [] for s in sections}
    for task in tasks:
        summary = TaskSummary.model_validate(task)
        if task.section_id is None:
            direct_tasks[task.category_id].append(summary)
        else:
            section_tasks[task.section_id].append(summary)

    sections_by_phase: dict[uuid.UUID, list[SectionNode]] = {p.id: [] for p in phases}
    for s in sections:
        sections_by_phase[s.phase_id].append(
            SectionNode(
                id=s.id,
                name=s.name,
                position=s.position,
                progress=progress.section(s.id),
                tasks=section_tasks[s.id],
            )
        )

    phases_by_category: dict[uuid.UUID, list[PhaseNode]] = {c.id: [] for c in categories}
    for p in phases:
        phases_by_category[p.category_id].append(
            PhaseNode(
                id=p.id,
                name=p.name,
                position=p.position,
                progress=progress.phase(p.id),
                sections=sections_by_phase[p.id],
            )
        )

    return [
        CategoryNode(
            id=c.id,
            name=c.name,
            position=c.position,
            progress=progress.category(c.id),
            tasks=direct_tasks[c.id],
            phases=phases_by_category[c.id],
        )
        for c in categories
    ]
