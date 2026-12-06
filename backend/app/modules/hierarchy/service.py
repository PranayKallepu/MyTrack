"""Phases and sections (D1, D2: sections only live inside phases)."""

import uuid

from sqlalchemy.orm import Session

from app.core.errors import NotFound
from app.core.ordering import check_full_order
from app.modules.categories import service as categories_service
from app.modules.hierarchy import repository
from app.modules.hierarchy.models import Phase, Section


def get_phase(db: Session, phase_id: uuid.UUID) -> Phase:
    phase = repository.get_phase(db, phase_id)
    if phase is None:
        raise NotFound("This phase no longer exists.")
    return phase


def get_section(db: Session, section_id: uuid.UUID) -> Section:
    section = repository.get_section(db, section_id)
    if section is None:
        raise NotFound("This section no longer exists.")
    return section


def find_section(db: Session, section_id: uuid.UUID) -> Section | None:
    return repository.get_section(db, section_id)


def section_category_id(db: Session, section: Section) -> uuid.UUID:
    return get_phase(db, section.phase_id).category_id


def list_phases(db: Session, category_ids: list[uuid.UUID]) -> list[Phase]:
    return repository.phases_for_categories(db, category_ids)


def list_sections(db: Session, phase_ids: list[uuid.UUID]) -> list[Section]:
    return repository.sections_for_phases(db, phase_ids)


def create_phase(db: Session, category_id: uuid.UUID, name: str) -> Phase:
    categories_service.get_category(db, category_id)
    phase = Phase(
        category_id=category_id,
        name=name,
        position=repository.next_phase_position(db, category_id),
    )
    repository.add(db, phase)
    db.commit()
    return phase


def rename_phase(db: Session, phase_id: uuid.UUID, name: str | None) -> Phase:
    phase = get_phase(db, phase_id)
    if name is not None:
        phase.name = name
        db.commit()
    return phase


def delete_phase(db: Session, phase_id: uuid.UUID) -> None:
    repository.delete(db, get_phase(db, phase_id))
    db.commit()


def reorder_phases(db: Session, category_id: uuid.UUID, ids: list[uuid.UUID]) -> None:
    categories_service.get_category(db, category_id)
    phases = repository.phases_for_categories(db, [category_id])
    check_full_order([p.id for p in phases], ids)
    by_id = {p.id: p for p in phases}
    for position, phase_id in enumerate(ids):
        by_id[phase_id].position = position
    db.commit()


def create_section(db: Session, phase_id: uuid.UUID, name: str) -> Section:
    get_phase(db, phase_id)
    section = Section(
        phase_id=phase_id, name=name, position=repository.next_section_position(db, phase_id)
    )
    repository.add(db, section)
    db.commit()
    return section


def rename_section(db: Session, section_id: uuid.UUID, name: str | None) -> Section:
    section = get_section(db, section_id)
    if name is not None:
        section.name = name
        db.commit()
    return section


def delete_section(db: Session, section_id: uuid.UUID) -> None:
    repository.delete(db, get_section(db, section_id))
    db.commit()


def reorder_sections(db: Session, phase_id: uuid.UUID, ids: list[uuid.UUID]) -> None:
    get_phase(db, phase_id)
    sections = repository.sections_for_phases(db, [phase_id])
    check_full_order([s.id for s in sections], ids)
    by_id = {s.id: s for s in sections}
    for position, section_id in enumerate(ids):
        by_id[section_id].position = position
    db.commit()
