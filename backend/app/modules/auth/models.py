from sqlalchemy import Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import TimestampedBase


class User(TimestampedBase):
    __tablename__ = "users"

    email: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
