import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.modules.auth.dependencies import get_current_user
from app.modules.tasks import service
from app.modules.tasks.schemas import (
    ParentProgress,
    TaskCreate,
    TaskMove,
    TaskOrder,
    TaskOut,
    TaskPatchResult,
    TaskUpdate,
)

router = APIRouter(tags=["tasks"], dependencies=[Depends(get_current_user)])
Db = Annotated[Session, Depends(get_db)]


@router.post(
    "/categories/{category_id}/tasks", response_model=TaskOut, status_code=status.HTTP_201_CREATED
)
def create_category_task(category_id: uuid.UUID, body: TaskCreate, db: Db) -> TaskOut:
    task = service.create_in_category(db, category_id, body.model_dump(exclude_unset=True))
    return TaskOut.model_validate(task)


@router.post(
    "/sections/{section_id}/tasks", response_model=TaskOut, status_code=status.HTTP_201_CREATED
)
def create_section_task(section_id: uuid.UUID, body: TaskCreate, db: Db) -> TaskOut:
    task = service.create_in_section(db, section_id, body.model_dump(exclude_unset=True))
    return TaskOut.model_validate(task)


# Declared before /tasks/{task_id} routes so "order" is never read as an id.
@router.put("/tasks/order", status_code=status.HTTP_204_NO_CONTENT)
def reorder_tasks(body: TaskOrder, db: Db) -> None:
    service.reorder_tasks(db, body.category_id, body.section_id, body.ids)


@router.get("/tasks/{task_id}", response_model=TaskOut)
def get_task(task_id: uuid.UUID, db: Db) -> TaskOut:
    return TaskOut.model_validate(service.get_task(db, task_id))


@router.patch("/tasks/{task_id}", response_model=TaskPatchResult)
def update_task(task_id: uuid.UUID, body: TaskUpdate, db: Db) -> TaskPatchResult:
    """Returns the task plus the new progress of every parent (document 4 exception)."""
    task = service.update_task(db, task_id, body.changes())
    progress = ParentProgress.model_validate(service.parent_progress(db, task))
    return TaskPatchResult(task=TaskOut.model_validate(task), progress=progress)


@router.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: uuid.UUID, db: Db) -> None:
    service.delete_task(db, task_id)


@router.post("/tasks/{task_id}/move", response_model=TaskOut)
def move_task(task_id: uuid.UUID, body: TaskMove, db: Db) -> TaskOut:
    task = service.move_task(db, task_id, body.category_id, body.section_id, body.position)
    return TaskOut.model_validate(task)
