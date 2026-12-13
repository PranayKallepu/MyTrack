import uuid
from datetime import date, datetime
from typing import Annotated, ClassVar, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from app.core.schemas import PatchModel, Title200
from app.modules.progress.schemas import ProgressRef

TaskStatus = Literal["todo", "in_progress", "blocked", "done"]
TaskPriority = Literal["low", "medium", "high"]
Description = Annotated[str, StringConstraints(max_length=2000)]
Notes = Annotated[str, StringConstraints(max_length=50000)]


class TaskCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Title200
    status: TaskStatus = "todo"
    priority: TaskPriority = "medium"
    description: Description | None = None
    notes: Notes | None = None
    due_date: date | None = None


class TaskUpdate(PatchModel):
    not_nullable: ClassVar[frozenset[str]] = frozenset({"title", "status", "priority"})

    title: Title200 | None = None
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    description: Description | None = None
    notes: Notes | None = None
    due_date: date | None = None


class TaskMove(BaseModel):
    model_config = ConfigDict(extra="forbid")

    category_id: uuid.UUID
    section_id: uuid.UUID | None = None
    # Index in the target list; omitted means "at the end".
    position: Annotated[int, Field(ge=0)] | None = None


class TaskOrder(BaseModel):
    model_config = ConfigDict(extra="forbid")

    category_id: uuid.UUID
    section_id: uuid.UUID | None = None
    ids: list[uuid.UUID]


class TaskSummary(BaseModel):
    """A task as listed in the tree: no description or notes (document 4)."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    category_id: uuid.UUID
    section_id: uuid.UUID | None
    title: str
    status: TaskStatus
    priority: TaskPriority
    due_date: date | None
    completed_at: datetime | None
    position: int


class TaskOut(TaskSummary):
    description: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class ParentProgress(BaseModel):
    section: ProgressRef | None
    phase: ProgressRef | None
    category: ProgressRef
    project: ProgressRef | None  # null for tasks in a standalone category


class TaskPatchResult(BaseModel):
    task: TaskOut
    progress: ParentProgress
