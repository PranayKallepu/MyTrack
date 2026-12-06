import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modules.hierarchy.models import Phase, Section


def get_phase(db: Session, phase_id: uuid.UUID) -> Phase | None:
    return db.get(Phase, phase_id)


def get_section(db: Session, section_id: uuid.UUID) -> Section | None:
    return db.get(Section, section_id)


def phases_for_categories(db: Session, category_ids: list[uuid.UUID]) -> list[Phase]:
    if not category_ids:
        return []
    query = (
        select(Phase)
        .where(Phase.category_id.in_(category_ids))
        .order_by(Phase.position, Phase.created_at)
    )
    return list(db.scalars(query))


def sections_for_phases(db: Session, phase_ids: list[uuid.UUID]) -> list[Section]:
    if not phase_ids:
        return []
    query = (
        select(Section)
        .where(Section.phase_id.in_(phase_ids))
        .order_by(Section.position, Section.created_at)
    )
    return list(db.scalars(query))


def next_phase_position(db: Session, category_id: uuid.UUID) -> int:
    current = db.scalar(select(func.max(Phase.position)).where(Phase.category_id == category_id))
    return 0 if current is None else current + 1


def next_section_position(db: Session, phase_id: uuid.UUID) -> int:
    current = db.scalar(select(func.max(Section.position)).where(Section.phase_id == phase_id))
    return 0 if current is None else current + 1


def add(db: Session, item: Phase | Section) -> None:
    db.add(item)
    db.flush()


def delete(db: Session, item: Phase | Section) -> None:
    db.delete(item)
    db.flush()
