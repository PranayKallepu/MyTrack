from datetime import date, timedelta

from fastapi.testclient import TestClient

from tests.helpers import API, category_id, create_project, create_task, error_code, ok


def _day(offset: int) -> str:
    return (date.today() + timedelta(days=offset)).isoformat()


def test_requires_login(client: TestClient) -> None:
    assert error_code(client.get(f"{API}/dashboard"), 401) == "not_authenticated"


def test_dashboard_lists_overdue_and_due_soon(auth_client: TestClient) -> None:
    project = create_project(auth_client, "VSP", color="#6366F1")
    work = category_id(project, "Work")
    overdue = create_task(auth_client, category=work, title="late", due_date=_day(-2))
    today = create_task(auth_client, category=work, title="today", due_date=_day(0))
    soon = create_task(auth_client, category=work, title="soon", due_date=_day(7))
    create_task(auth_client, category=work, title="later", due_date=_day(8))
    create_task(auth_client, category=work, title="no date")
    create_task(auth_client, category=work, title="done late", due_date=_day(-1), status="done")

    data = ok(auth_client.get(f"{API}/dashboard"))
    assert data["today"] == _day(0)
    assert [t["id"] for t in data["overdue"]] == [overdue["id"]]
    assert [t["id"] for t in data["due_soon"]] == [today["id"], soon["id"]]
    item = data["overdue"][0]
    assert (item["project_name"], item["category_name"], item["project_color"]) == (
        "VSP",
        "Work",
        "#6366F1",
    )
    assert data["projects"][0]["progress"] == {"done": 1, "total": 6, "percent": 16}


def test_dashboard_window_and_archived_projects(auth_client: TestClient) -> None:
    active = create_project(auth_client, "Active")
    archived = create_project(auth_client, "Old")
    create_task(auth_client, category=category_id(active, "Work"), due_date=_day(3))
    create_task(auth_client, category=category_id(archived, "Work"), due_date=_day(-3))
    ok(auth_client.patch(f"{API}/projects/{archived['id']}", json={"status": "archived"}))

    data = ok(auth_client.get(f"{API}/dashboard?due_within_days=2"))
    assert data["overdue"] == []
    assert data["due_soon"] == []
    assert [p["name"] for p in data["projects"]] == ["Active"]
    assert len(ok(auth_client.get(f"{API}/dashboard?due_within_days=3"))["due_soon"]) == 1


def test_dashboard_validation(auth_client: TestClient) -> None:
    assert (
        error_code(auth_client.get(f"{API}/dashboard?due_within_days=-1"), 422)
        == "validation_error"
    )
    assert (
        error_code(auth_client.get(f"{API}/dashboard?due_within_days=abc"), 422)
        == "validation_error"
    )
