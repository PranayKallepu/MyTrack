"""Progress calculation (document 5, "Progress calculation rules"). Read-only."""

import uuid
from dataclasses import dataclass, field

from sqlalchemy.orm import Session

from app.modules.progress import repository
from app.modules.progress.schemas import Progress, ProgressRef

EMPTY = Progress(done=0, total=0, percent=0)


def calculate(done: int, total: int) -> Progress:
    """Task-weighted progress, rounded down so 100% means truly finished.
    An empty group is 0 / 0 rather than a division error."""
    if total <= 0:
        return EMPTY
    return Progress(done=done, total=total, percent=done * 100 // total)


@dataclass
class ProjectProgress:
    project: Progress = field(default_factory=lambda: EMPTY)
    categories: dict[uuid.UUID, Progress] = field(default_factory=dict)
    phases: dict[uuid.UUID, Progress] = field(default_factory=dict)
    sections: dict[uuid.UUID, Progress] = field(default_factory=dict)

    def category(self, category_id: uuid.UUID) -> Progress:
        return self.categories.get(category_id, EMPTY)

    def phase(self, phase_id: uuid.UUID) -> Progress:
        return self.phases.get(phase_id, EMPTY)

    def section(self, section_id: uuid.UUID) -> Progress:
        return self.sections.get(section_id, EMPTY)


def project_progress(db: Session, project_id: uuid.UUID) -> ProjectProgress:
    return _build(repository.project_tree_rows(db, project_id))


def category_tree_progress(db: Session, category_id: uuid.UUID) -> ProjectProgress:
    """Progress inside one category (for standalone categories); `project` is that category."""
    return _build(repository.category_tree_rows(db, category_id))


def _build(rows: list[repository.TreeRow]) -> ProjectProgress:
    result = ProjectProgress()
    for row in rows:
        progress = calculate(row.done, row.total)
        if row.level == repository.LEVEL_PROJECT:
            result.project = progress
        elif row.level == repository.LEVEL_CATEGORY and row.category_id:
            result.categories[row.category_id] = progress
        # Rows with no phase/section are direct category tasks; they belong to no phase.
        elif row.level == repository.LEVEL_PHASE and row.phase_id:
            result.phases[row.phase_id] = progress
        elif row.level == repository.LEVEL_SECTION and row.section_id:
            result.sections[row.section_id] = progress
    return result


def projects_progress(db: Session, project_ids: list[uuid.UUID]) -> dict[uuid.UUID, Progress]:
    totals = repository.project_totals(db, project_ids)
    return {pid: calculate(*totals.get(pid, (0, 0))) for pid in project_ids}


def categories_progress(db: Session, category_ids: list[uuid.UUID]) -> dict[uuid.UUID, Progress]:
    totals = repository.category_totals(db, category_ids)
    return {cid: calculate(*totals.get(cid, (0, 0))) for cid in category_ids}


def task_parents_progress(
    db: Session,
    *,
    project_id: uuid.UUID | None,
    category_id: uuid.UUID,
    phase_id: uuid.UUID | None,
    section_id: uuid.UUID | None,
) -> dict[str, ProgressRef | None]:
    """Progress of every container above one task, for PATCH /tasks/{id}."""

    def ref(container_id: uuid.UUID, counts: tuple[int, int]) -> ProgressRef:
        return ProgressRef(id=container_id, **calculate(*counts).model_dump())

    project = projects_progress(db, [project_id])[project_id] if project_id else None
    return {
        "section": ref(section_id, repository.section_counts(db, section_id))
        if section_id
        else None,
        "phase": ref(phase_id, repository.phase_counts(db, phase_id)) if phase_id else None,
        "category": ref(category_id, repository.category_counts(db, category_id)),
        "project": ProgressRef(id=project_id, **project.model_dump())
        if project_id and project
        else None,
    }
