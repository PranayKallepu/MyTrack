import uuid
from datetime import datetime
from typing import ClassVar, Literal

from pydantic import BaseModel, ConfigDict

from app.core.schemas import HexColor, Name120, PatchModel
from app.modules.categories.schemas import CategoryBrief, CategoryNode
from app.modules.progress.schemas import Progress

ProjectStatus = Literal["active", "archived"]


class ProjectCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Name120
    description: str | None = None
    color: HexColor | None = None


class ProjectUpdate(PatchModel):
    not_nullable: ClassVar[frozenset[str]] = frozenset({"name", "status"})

    name: Name120 | None = None
    description: str | None = None
    color: HexColor | None = None
    status: ProjectStatus | None = None


class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: str | None
    color: str | None
    status: ProjectStatus
    position: int
    created_at: datetime
    updated_at: datetime


class ProjectCreated(ProjectOut):
    categories: list[CategoryBrief]


class ProjectWithProgress(ProjectOut):
    progress: Progress


class ProjectTree(ProjectWithProgress):
    categories: list[CategoryNode]
