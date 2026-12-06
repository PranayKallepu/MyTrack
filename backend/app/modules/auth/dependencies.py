from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.db import get_db
from app.core.errors import Unauthorized
from app.core.security import read_session_token
from app.modules.auth import service
from app.modules.auth.models import User


def get_current_user(request: Request, db: Annotated[Session, Depends(get_db)]) -> User:
    token = request.cookies.get(get_settings().cookie_name)
    user_id = read_session_token(token) if token else None
    user = service.get_user(db, user_id) if user_id else None
    if user is None:
        raise Unauthorized("Please log in.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
