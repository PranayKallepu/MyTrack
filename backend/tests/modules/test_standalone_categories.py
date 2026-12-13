"""Standalone categories (version 1.2): categories with project_id = null (documents 3 and 4)."""

from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.modules.categories.models import Category
from tests.helpers import (
    API,
    MISSING_ID,
    category_id,
    create_phase,
    create_project,
    create_section,
    create_task,
    error_code,
    ok,
    set_status,
)


def _create(client: TestClient, name: str = "Notes") -> dict:
    return ok(client.post(f"{API}/categories", json={"name": name}), 201)


def test_requires_login(client: TestClient) -> None:
    assert error_code(client.get(f"{API}/categories"), 401) == "not_authenticated"
    assert (
        error_code(client.post(f"{API}/categories", json={"name": "x"}), 401) == "not_authenticated"
    )
    assert (
        error_code(client.put(f"{API}/categories/order", json={"ids": []}), 401)
        == "not_authenticated"
    )
    assert error_code(client.get(f"{API}/categories/{MISSING_ID}/tree"), 401) == "not_authenticated"
    assert (
        error_code(
            client.post(f"{API}/categories/{MISSING_ID}/move", json={"project_id": None}), 401
        )
        == "not_authenticated"
    )


def test_create_and_list_in_order(auth_client: TestClient) -> None:
    first, second = _create(auth_client, "Notes"), _create(auth_client, "Reading")
    assert (first["project_id"], first["position"], second["position"]) == (None, 0, 1)
    listed = ok(auth_client.get(f"{API}/categories"))
    assert [c["name"] for c in listed] == ["Notes", "Reading"]
    assert listed[0]["progress"] == {"done": 0, "total": 0, "percent": 0}


def test_standalone_categories_are_not_listed_in_projects(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    _create(auth_client)
    cats = ok(auth_client.get(f"{API}/projects/{project['id']}/categories"))
    assert [c["name"] for c in cats] == ["Work", "Bugs", "Learning"]
    assert [c["name"] for c in ok(auth_client.get(f"{API}/categories"))] == ["Notes"]


def test_name_unique_among_standalone_ignoring_case(auth_client: TestClient) -> None:
    _create(auth_client, "Notes")
    response = auth_client.post(f"{API}/categories", json={"name": "notes"})
    assert error_code(response, 409) == "category_name_taken"
    # The same name is fine inside a project.
    project = create_project(auth_client)
    ok(auth_client.post(f"{API}/projects/{project['id']}/categories", json={"name": "Notes"}), 201)


def test_create_validation(auth_client: TestClient) -> None:
    for body in ({"name": ""}, {"name": "x" * 81}, {}, {"name": "ok", "extra": 1}):
        assert (
            error_code(auth_client.post(f"{API}/categories", json=body), 422) == "validation_error"
        )


def test_rename_and_delete_standalone(auth_client: TestClient) -> None:
    notes, reading = _create(auth_client, "Notes"), _create(auth_client, "Reading")
    renamed = ok(auth_client.patch(f"{API}/categories/{notes['id']}", json={"name": "Ideas"}))
    assert renamed["name"] == "Ideas"
    response = auth_client.patch(f"{API}/categories/{notes['id']}", json={"name": "reading"})
    assert error_code(response, 409) == "category_name_taken"
    ok(auth_client.delete(f"{API}/categories/{reading['id']}"), 204)
    assert [c["name"] for c in ok(auth_client.get(f"{API}/categories"))] == ["Ideas"]


def test_reorder_standalone(auth_client: TestClient) -> None:
    a, b, c = (_create(auth_client, n) for n in ("A", "B", "C"))
    ok(auth_client.put(f"{API}/categories/order", json={"ids": [c["id"], a["id"], b["id"]]}), 204)
    assert [x["name"] for x in ok(auth_client.get(f"{API}/categories"))] == ["C", "A", "B"]
    bad = auth_client.put(f"{API}/categories/order", json={"ids": [a["id"]]})
    assert error_code(bad, 422) == "invalid_order"


def test_reorder_rejects_project_categories(auth_client: TestClient) -> None:
    a = _create(auth_client, "A")
    work = category_id(create_project(auth_client), "Work")
    bad = auth_client.put(f"{API}/categories/order", json={"ids": [a["id"], work]})
    assert error_code(bad, 422) == "invalid_order"


def test_tree_has_phases_sections_tasks_and_progress(auth_client: TestClient) -> None:
    cat = _create(auth_client)
    phase = create_phase(auth_client, cat["id"], "Stage 1")
    section = create_section(auth_client, phase["id"], "Part A")
    direct = create_task(auth_client, category=cat["id"], title="direct")
    inner = create_task(auth_client, section=section["id"], title="inner")
    set_status(auth_client, direct["id"], "done")

    tree = ok(auth_client.get(f"{API}/categories/{cat['id']}/tree"))
    assert tree["project_id"] is None
    assert tree["progress"] == {"done": 1, "total": 2, "percent": 50}
    assert [t["id"] for t in tree["tasks"]] == [direct["id"]]
    assert tree["phases"][0]["progress"] == {"done": 0, "total": 1, "percent": 0}
    assert tree["phases"][0]["sections"][0]["tasks"][0]["id"] == inner["id"]
    assert ok(auth_client.get(f"{API}/categories"))[0]["progress"]["total"] == 2


def test_tree_404(auth_client: TestClient) -> None:
    assert error_code(auth_client.get(f"{API}/categories/{MISSING_ID}/tree"), 404) == "not_found"


def test_task_progress_has_no_project_for_standalone(auth_client: TestClient) -> None:
    cat = _create(auth_client)
    task = create_task(auth_client, category=cat["id"])
    result = ok(auth_client.patch(f"{API}/tasks/{task['id']}", json={"status": "done"}))
    assert result["progress"]["project"] is None
    assert result["progress"]["category"]["percent"] == 100


def test_standalone_tasks_do_not_count_toward_projects(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    cat = _create(auth_client)
    create_task(auth_client, category=cat["id"])
    tree = ok(auth_client.get(f"{API}/projects/{project['id']}/tree"))
    assert tree["progress"]["total"] == 0


def test_move_task_between_standalone_but_not_into_a_project(auth_client: TestClient) -> None:
    a, b = _create(auth_client, "A"), _create(auth_client, "B")
    task = create_task(auth_client, category=a["id"])
    moved = ok(auth_client.post(f"{API}/tasks/{task['id']}/move", json={"category_id": b["id"]}))
    assert moved["category_id"] == b["id"]
    work = category_id(create_project(auth_client), "Work")
    response = auth_client.post(f"{API}/tasks/{task['id']}/move", json={"category_id": work})
    assert error_code(response, 422) == "invalid_move_target"


def test_move_category_into_project_and_back(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    cat = _create(auth_client, "Notes")
    task = create_task(auth_client, category=cat["id"], status="done")

    moved = ok(
        auth_client.post(f"{API}/categories/{cat['id']}/move", json={"project_id": project["id"]})
    )
    assert (moved["project_id"], moved["position"]) == (project["id"], 3)
    assert ok(auth_client.get(f"{API}/categories")) == []
    tree = ok(auth_client.get(f"{API}/projects/{project['id']}/tree"))
    assert tree["progress"] == {"done": 1, "total": 1, "percent": 100}
    assert ok(auth_client.get(f"{API}/tasks/{task['id']}"))["category_id"] == cat["id"]

    back = ok(auth_client.post(f"{API}/categories/{cat['id']}/move", json={"project_id": None}))
    assert (back["project_id"], back["position"]) == (None, 0)
    assert ok(auth_client.get(f"{API}/projects/{project['id']}/tree"))["progress"]["total"] == 0


def test_move_to_same_place_is_a_no_op(auth_client: TestClient) -> None:
    cat = _create(auth_client)
    moved = ok(auth_client.post(f"{API}/categories/{cat['id']}/move", json={"project_id": None}))
    assert moved["id"] == cat["id"]


def test_move_conflicts_and_errors(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    clash = _create(auth_client, "Work")
    response = auth_client.post(
        f"{API}/categories/{clash['id']}/move", json={"project_id": project["id"]}
    )
    assert error_code(response, 409) == "category_name_taken"
    # Moving a project category out when a standalone one has the same name.
    work = category_id(project, "Work")
    response = auth_client.post(f"{API}/categories/{work}/move", json={"project_id": None})
    assert error_code(response, 409) == "category_name_taken"
    missing = auth_client.post(f"{API}/categories/{MISSING_ID}/move", json={"project_id": None})
    assert error_code(missing, 404) == "not_found"
    no_project = auth_client.post(
        f"{API}/categories/{clash['id']}/move", json={"project_id": MISSING_ID}
    )
    assert error_code(no_project, 404) == "not_found"
    assert error_code(auth_client.post(f"{API}/categories/{clash['id']}/move", json={}), 422) == (
        "validation_error"
    )


def test_move_into_archived_project_is_rejected(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    ok(auth_client.patch(f"{API}/projects/{project['id']}", json={"status": "archived"}))
    cat = _create(auth_client)
    response = auth_client.post(
        f"{API}/categories/{cat['id']}/move", json={"project_id": project["id"]}
    )
    assert error_code(response, 422) == "invalid_move_target"


def test_deleting_a_project_deletes_moved_categories(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    cat = _create(auth_client)
    ok(auth_client.post(f"{API}/categories/{cat['id']}/move", json={"project_id": project["id"]}))
    ok(auth_client.delete(f"{API}/projects/{project['id']}"), 204)
    assert error_code(auth_client.get(f"{API}/categories/{cat['id']}/tree"), 404) == "not_found"


def test_dashboard_lists_standalone_categories_and_tasks(auth_client: TestClient) -> None:
    cat = _create(auth_client, "Notes")
    late = (date.today() - timedelta(days=1)).isoformat()
    task = create_task(auth_client, category=cat["id"], title="late", due_date=late)
    data = ok(auth_client.get(f"{API}/dashboard"))
    assert [c["name"] for c in data["standalone_categories"]] == ["Notes"]
    assert data["standalone_categories"][0]["progress"]["total"] == 1
    item = data["overdue"][0]
    assert item["id"] == task["id"]
    assert (item["project_id"], item["project_name"], item["project_color"]) == (None, None, None)
    assert item["category_name"] == "Notes"


def test_dashboard_still_hides_archived_project_tasks(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    late = (date.today() - timedelta(days=1)).isoformat()
    create_task(auth_client, category=category_id(project, "Work"), due_date=late)
    ok(auth_client.patch(f"{API}/projects/{project['id']}", json={"status": "archived"}))
    assert ok(auth_client.get(f"{API}/dashboard"))["overdue"] == []


def test_database_rejects_duplicate_standalone_names(db: Session) -> None:
    """The partial unique index is the last line of defence (a plain UNIQUE ignores NULLs)."""
    db.add_all([Category(name="Notes", position=0), Category(name="Notes", position=1)])
    with pytest.raises(IntegrityError):
        db.flush()
    db.rollback()


def test_route_order_put_order_is_not_shadowed(auth_client: TestClient) -> None:
    """PUT /categories/order must not be read as a category id."""
    response = auth_client.put(f"{API}/categories/order", json={"ids": []})
    assert response.status_code == 204
