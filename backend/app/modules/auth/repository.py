import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.auth.models import User


def get_by_email(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == email))


def get_by_id(db: Session, user_id: uuid.UUID) -> User | None:
    return db.get(User, user_id)


def add(db: Session, user: User) -> User:
    db.add(user)
    db.flush()
    return user
