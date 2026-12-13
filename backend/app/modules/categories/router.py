import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.schemas import OrderRequest
from app.modules.auth.dependencies import get_current_user
from app.modules.categories import service
from app.modules.categories.schemas import (
    CategoryCreate,
    CategoryMove,
    CategoryOut,
    CategoryTree,
    CategoryUpdate,
    CategoryWithProgress,
)

router = APIRouter(tags=["categories"], dependencies=[Depends(get_current_user)])
Db = Annotated[Session, Depends(get_db)]


@router.get("/categories", response_model=list[CategoryWithProgress])
def list_standalone(db: Db) -> list[CategoryWithProgress]:
    return [
        CategoryWithProgress(**CategoryOut.model_validate(c).model_dump(), progress=p)
        for c, p in service.list_standalone_with_progress(db)
    ]


@router.post("/categories", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_standalone(body: CategoryCreate, db: Db) -> CategoryOut:
    return CategoryOut.model_validate(service.create_standalone(db, body.name))


@router.put("/categories/order", status_code=status.HTTP_204_NO_CONTENT)
def reorder_standalone(body: OrderRequest, db: Db) -> None:
    service.reorder_standalone(db, body.ids)


@router.get("/categories/{category_id}/tree", response_model=CategoryTree)
def get_category_tree(category_id: uuid.UUID, db: Db) -> CategoryTree:
    return service.get_tree(db, category_id)


@router.post("/categories/{category_id}/move", response_model=CategoryOut)
def move_category(category_id: uuid.UUID, body: CategoryMove, db: Db) -> CategoryOut:
    return CategoryOut.model_validate(service.move_category(db, category_id, body.project_id))


@router.get("/projects/{project_id}/categories", response_model=list[CategoryWithProgress])
def list_categories(project_id: uuid.UUID, db: Db) -> list[CategoryWithProgress]:
    return [
        CategoryWithProgress(**CategoryOut.model_validate(c).model_dump(), progress=p)
        for c, p in service.list_with_progress(db, project_id)
    ]


@router.post(
    "/projects/{project_id}/categories",
    response_model=CategoryOut,
    status_code=status.HTTP_201_CREATED,
)
def create_category(project_id: uuid.UUID, body: CategoryCreate, db: Db) -> CategoryOut:
    return CategoryOut.model_validate(service.create_category(db, project_id, body.name))


@router.patch("/categories/{category_id}", response_model=CategoryOut)
def update_category(category_id: uuid.UUID, body: CategoryUpdate, db: Db) -> CategoryOut:
    return CategoryOut.model_validate(service.rename_category(db, category_id, body.name))


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: uuid.UUID, db: Db) -> None:
    service.delete_category(db, category_id)


@router.put("/projects/{project_id}/categories/order", status_code=status.HTTP_204_NO_CONTENT)
def reorder_categories(project_id: uuid.UUID, body: OrderRequest, db: Db) -> None:
    service.reorder_categories(db, project_id, body.ids)
