import uuid

from pydantic import BaseModel


class Progress(BaseModel):
    done: int
    total: int
    percent: int


class ProgressRef(Progress):
    """Progress of one named container, used in the PATCH /tasks/{id} response."""

    id: uuid.UUID
