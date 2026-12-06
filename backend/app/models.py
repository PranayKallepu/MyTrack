"""Imports every module's SQLAlchemy models so Alembic and tests see the full metadata."""

from app.core.db import Base
from app.modules.auth.models import User
from app.modules.categories.models import Category
from app.modules.hierarchy.models import Phase, Section
from app.modules.projects.models import Project
from app.modules.tasks.models import Task

metadata = Base.metadata

__all__ = ["Category", "Phase", "Project", "Section", "Task", "User", "metadata"]
