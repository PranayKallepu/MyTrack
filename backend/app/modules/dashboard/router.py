from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.modules.auth.dependencies import get_current_user
from app.modules.dashboard import service
from app.modules.dashboard.schemas import Dashboard

router = APIRouter(tags=["dashboard"], dependencies=[Depends(get_current_user)])


@router.get("/dashboard", response_model=Dashboard)
def get_dashboard(
    db: Annotated[Session, Depends(get_db)],
    due_within_days: Annotated[int, Query(ge=0, le=365)] = 7,
) -> Dashboard:
    return service.get_dashboard(db, due_within_days)
