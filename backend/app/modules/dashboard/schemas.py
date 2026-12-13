import uuid
from datetime import date

from pydantic import BaseModel

from app.modules.categories.schemas import CategoryWithProgress
from app.modules.projects.schemas import ProjectWithProgress
from app.modules.tasks.schemas import TaskPriority, TaskStatus


class DashboardTask(BaseModel):
    id: uuid.UUID
    title: str
    status: TaskStatus
    priority: TaskPriority
    due_date: date
    # Null for tasks in a standalone category.
    project_id: uuid.UUID | None
    project_name: str | None
    project_color: str | None
    category_id: uuid.UUID
    category_name: str
    section_id: uuid.UUID | None


class Dashboard(BaseModel):
    today: date
    projects: list[ProjectWithProgress]
    standalone_categories: list[CategoryWithProgress]
    overdue: list[DashboardTask]
    due_soon: list[DashboardTask]
