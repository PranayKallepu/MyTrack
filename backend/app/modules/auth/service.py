import uuid

from sqlalchemy.orm import Session

from app.core.errors import Conflict, Unauthorized
from app.core.security import hash_password, verify_password
from app.modules.auth import repository
from app.modules.auth.models import User

# Verified when the email is unknown, so a wrong email takes as long as a wrong password.
_DUMMY_HASH = hash_password("not-a-real-password")


def authenticate(db: Session, email: str, password: str) -> User:
    user = repository.get_by_email(db, email)
    if user is None:
        verify_password(password, _DUMMY_HASH)
        raise Unauthorized("Wrong email or password.", code="invalid_credentials")
    if not verify_password(password, user.password_hash):
        raise Unauthorized("Wrong email or password.", code="invalid_credentials")
    return user


def get_user(db: Session, user_id: uuid.UUID) -> User | None:
    return repository.get_by_id(db, user_id)


def create_user(db: Session, email: str, password: str) -> User:
    email = email.strip().lower()
    if repository.get_by_email(db, email) is not None:
        raise Conflict(f'A user with email "{email}" already exists.', code="email_taken")
    user = repository.add(db, User(email=email, password_hash=hash_password(password)))
    db.commit()
    return user


def set_password(db: Session, email: str, password: str) -> User:
    user = repository.get_by_email(db, email.strip().lower())
    if user is None:
        raise Unauthorized("No user with that email.", code="invalid_credentials")
    user.password_hash = hash_password(password)
    db.commit()
    return user
