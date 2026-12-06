import uuid
from datetime import datetime
from typing import ClassVar

from pydantic import BaseModel, ConfigDict

from app.core.schemas import Name120, PatchModel
from app.modules.progress.schemas import Progress
from app.modules.tasks.schemas import TaskSummary


class NameCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Name120


class NameUpdate(PatchModel):
    not_nullable: ClassVar[frozenset[str]] = frozenset({"name"})

    name: Name120 | None = None


class PhaseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    category_id: uuid.UUID
    name: str
    position: int
    created_at: datetime
    updated_at: datetime


class SectionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    phase_id: uuid.UUID
    name: str
    position: int
    created_at: datetime
    updated_at: datetime


class SectionNode(BaseModel):
    id: uuid.UUID
    name: str
    position: int
    progress: Progress
    tasks: list[TaskSummary]


class PhaseNode(BaseModel):
    id: uuid.UUID
    name: str
    position: int
    progress: Progress
    sections: list[SectionNode]
