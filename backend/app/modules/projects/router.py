import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.schemas import OrderRequest
from app.modules.auth.dependencies import get_current_user
from app.modules.categories.schemas import CategoryBrief
from app.modules.projects import service
from app.modules.projects.schemas import (
    ProjectCreate,
    ProjectCreated,
    ProjectOut,
    ProjectStatus,
    ProjectTree,
    ProjectUpdate,
    ProjectWithProgress,
)

router = APIRouter(prefix="/projects", tags=["projects"], dependencies=[Depends(get_current_user)])
Db = Annotated[Session, Depends(get_db)]


@router.get("", response_model=list[ProjectWithProgress])
def list_projects(
    db: Db, status: Annotated[ProjectStatus | None, Query()] = None
) -> list[ProjectWithProgress]:
    return [
        ProjectWithProgress(**ProjectOut.model_validate(p).model_dump(), progress=progress)
        for p, progress in service.list_projects(db, status)
    ]


@router.post("", response_model=ProjectCreated, status_code=status.HTTP_201_CREATED)
def create_project(body: ProjectCreate, db: Db) -> ProjectCreated:
    project, categories = service.create_project(db, body.model_dump())
    return ProjectCreated(
        **ProjectOut.model_validate(project).model_dump(),
        categories=[CategoryBrief.model_validate(c) for c in categories],
    )


@router.put("/order", status_code=status.HTTP_204_NO_CONTENT)
def reorder_projects(body: OrderRequest, db: Db) -> None:
    service.reorder_projects(db, body.ids)


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(project_id: uuid.UUID, db: Db) -> ProjectOut:
    return ProjectOut.model_validate(service.get_project(db, project_id))


@router.patch("/{project_id}", response_model=ProjectOut)
def update_project(project_id: uuid.UUID, body: ProjectUpdate, db: Db) -> ProjectOut:
    return ProjectOut.model_validate(service.update_project(db, project_id, body.changes()))


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: uuid.UUID, db: Db) -> None:
    service.delete_project(db, project_id)


@router.get("/{project_id}/tree", response_model=ProjectTree)
def get_tree(project_id: uuid.UUID, db: Db) -> ProjectTree:
    return service.get_tree(db, project_id)
