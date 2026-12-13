from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.modules.categories import service as categories_service
from app.modules.categories.schemas import CategoryOut, CategoryWithProgress
from app.modules.dashboard.schemas import Dashboard, DashboardTask
from app.modules.projects import service as projects_service
from app.modules.projects.schemas import ProjectOut, ProjectWithProgress
from app.modules.tasks import service as tasks_service


def get_dashboard(db: Session, due_within_days: int, today: date | None = None) -> Dashboard:
    """Active projects and standalone categories with progress, plus open tasks that are
    overdue or due soon across all active projects and standalone categories."""
    today = today or date.today()  # the app runs in the owner's time zone
    projects = projects_service.list_projects(db, "active")
    projects_by_id = {p.id: p for p, _ in projects}

    tasks = tasks_service.list_open_due_until(db, today + timedelta(days=due_within_days))
    categories = {
        c.id: c for c in categories_service.get_categories(db, list({t.category_id for t in tasks}))
    }

    overdue: list[DashboardTask] = []
    due_soon: list[DashboardTask] = []
    for task in tasks:
        category = categories[task.category_id]
        project = projects_by_id.get(category.project_id) if category.project_id else None
        if task.due_date is None or (category.project_id and project is None):
            continue  # archived project
        item = DashboardTask(
            id=task.id,
            title=task.title,
            status=task.status,  # type: ignore[arg-type]
            priority=task.priority,  # type: ignore[arg-type]
            due_date=task.due_date,
            project_id=project.id if project else None,
            project_name=project.name if project else None,
            project_color=project.color if project else None,
            category_id=category.id,
            category_name=category.name,
            section_id=task.section_id,
        )
        (overdue if task.due_date < today else due_soon).append(item)

    return Dashboard(
        today=today,
        projects=[
            ProjectWithProgress(**ProjectOut.model_validate(p).model_dump(), progress=progress)
            for p, progress in projects
        ],
        standalone_categories=[
            CategoryWithProgress(**CategoryOut.model_validate(c).model_dump(), progress=progress)
            for c, progress in categories_service.list_standalone_with_progress(db)
        ],
        overdue=overdue,
        due_soon=due_soon,
    )
