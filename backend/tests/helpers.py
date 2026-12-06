"""Small API helpers so tests read like the flows in document 2."""

from typing import Any

from fastapi.testclient import TestClient

API = "/api/v1"
MISSING_ID = "00000000-0000-0000-0000-000000000000"


def ok(response: Any, status: int = 200) -> Any:
    assert response.status_code == status, response.text
    return None if status == 204 else response.json()


def error_code(response: Any, status: int) -> str:
    assert response.status_code == status, response.text
    return response.json()["error"]["code"]


def create_project(client: TestClient, name: str = "VSP Phone", **extra: Any) -> dict:
    return ok(client.post(f"{API}/projects", json={"name": name, **extra}), 201)


def category_id(project: dict, name: str) -> str:
    return next(c["id"] for c in project["categories"] if c["name"] == name)


def create_phase(client: TestClient, category_id: str, name: str = "Phase 1") -> dict:
    return ok(client.post(f"{API}/categories/{category_id}/phases", json={"name": name}), 201)


def create_section(client: TestClient, phase_id: str, name: str = "Dart basics") -> dict:
    return ok(client.post(f"{API}/phases/{phase_id}/sections", json={"name": name}), 201)


def create_task(
    client: TestClient,
    *,
    category: str | None = None,
    section: str | None = None,
    title: str = "Task",
    **extra: Any,
) -> dict:
    parent = f"categories/{category}" if category else f"sections/{section}"
    return ok(client.post(f"{API}/{parent}/tasks", json={"title": title, **extra}), 201)


def set_status(client: TestClient, task_id: str, status: str) -> dict:
    return ok(client.patch(f"{API}/tasks/{task_id}", json={"status": status}))
