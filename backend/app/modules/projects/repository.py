import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modules.projects.models import Project


def list_projects(db: Session, status: str | None) -> list[Project]:
    query = select(Project).order_by(Project.position, Project.created_at)
    if status is not None:
        query = query.where(Project.status == status)
    return list(db.scalars(query))


def get(db: Session, project_id: uuid.UUID) -> Project | None:
    return db.get(Project, project_id)


def next_position(db: Session, status: str) -> int:
    current = db.scalar(select(func.max(Project.position)).where(Project.status == status))
    return 0 if current is None else current + 1


def add(db: Session, project: Project) -> Project:
    db.add(project)
    db.flush()
    return project


def delete(db: Session, project: Project) -> None:
    db.delete(project)
    db.flush()
