import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.schemas import OrderRequest
from app.modules.auth.dependencies import get_current_user
from app.modules.hierarchy import service
from app.modules.hierarchy.schemas import NameCreate, NameUpdate, PhaseOut, SectionOut

router = APIRouter(tags=["phases and sections"], dependencies=[Depends(get_current_user)])
Db = Annotated[Session, Depends(get_db)]


@router.post(
    "/categories/{category_id}/phases", response_model=PhaseOut, status_code=status.HTTP_201_CREATED
)
def create_phase(category_id: uuid.UUID, body: NameCreate, db: Db) -> PhaseOut:
    return PhaseOut.model_validate(service.create_phase(db, category_id, body.name))


@router.patch("/phases/{phase_id}", response_model=PhaseOut)
def update_phase(phase_id: uuid.UUID, body: NameUpdate, db: Db) -> PhaseOut:
    return PhaseOut.model_validate(service.rename_phase(db, phase_id, body.name))


@router.delete("/phases/{phase_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_phase(phase_id: uuid.UUID, db: Db) -> None:
    service.delete_phase(db, phase_id)


@router.put("/categories/{category_id}/phases/order", status_code=status.HTTP_204_NO_CONTENT)
def reorder_phases(category_id: uuid.UUID, body: OrderRequest, db: Db) -> None:
    service.reorder_phases(db, category_id, body.ids)


@router.post(
    "/phases/{phase_id}/sections", response_model=SectionOut, status_code=status.HTTP_201_CREATED
)
def create_section(phase_id: uuid.UUID, body: NameCreate, db: Db) -> SectionOut:
    return SectionOut.model_validate(service.create_section(db, phase_id, body.name))


@router.patch("/sections/{section_id}", response_model=SectionOut)
def update_section(section_id: uuid.UUID, body: NameUpdate, db: Db) -> SectionOut:
    return SectionOut.model_validate(service.rename_section(db, section_id, body.name))


@router.delete("/sections/{section_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_section(section_id: uuid.UUID, db: Db) -> None:
    service.delete_section(db, section_id)


@router.put("/phases/{phase_id}/sections/order", status_code=status.HTTP_204_NO_CONTENT)
def reorder_sections(phase_id: uuid.UUID, body: OrderRequest, db: Db) -> None:
    service.reorder_sections(db, phase_id, body.ids)
