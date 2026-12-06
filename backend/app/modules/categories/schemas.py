import uuid
from datetime import datetime
from typing import ClassVar

from pydantic import BaseModel, ConfigDict

from app.core.schemas import Name80, PatchModel
from app.modules.hierarchy.schemas import PhaseNode
from app.modules.progress.schemas import Progress
from app.modules.tasks.schemas import TaskSummary


class CategoryCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Name80


class CategoryUpdate(PatchModel):
    not_nullable: ClassVar[frozenset[str]] = frozenset({"name"})

    name: Name80 | None = None


class CategoryBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    position: int


class CategoryOut(CategoryBrief):
    project_id: uuid.UUID
    created_at: datetime
    updated_at: datetime


class CategoryWithProgress(CategoryOut):
    progress: Progress


class CategoryNode(BaseModel):
    id: uuid.UUID
    name: str
    position: int
    progress: Progress
    tasks: list[TaskSummary]
    phases: list[PhaseNode]
