import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.modules.tasks import service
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
)


@pytest.fixture
def setup(auth_client: TestClient) -> dict:
    project = create_project(auth_client)
    learning = category_id(project, "Learning")
    work = category_id(project, "Work")
    phase = create_phase(auth_client, learning)
    section = create_section(auth_client, phase["id"])
    return {
        "project": project,
        "learning": learning,
        "work": work,
        "phase": phase,
        "section": section,
    }


def test_requires_login(client: TestClient) -> None:
    assert error_code(client.get(f"{API}/tasks/{MISSING_ID}"), 401) == "not_authenticated"
    assert (
        error_code(client.patch(f"{API}/tasks/{MISSING_ID}", json={}), 401) == "not_authenticated"
    )
    assert error_code(client.put(f"{API}/tasks/order", json={}), 401) == "not_authenticated"


def test_create_task_in_category_with_defaults(auth_client: TestClient, setup: dict) -> None:
    task = create_task(auth_client, category=setup["learning"], title="  Set up SDK ")
    assert task["title"] == "Set up SDK"
    assert (task["status"], task["priority"]) == ("todo", "medium")
    assert task["section_id"] is None
    assert task["category_id"] == setup["learning"]
    assert task["completed_at"] is None
    assert create_task(auth_client, category=setup["learning"])["position"] == 1


def test_create_task_in_section_sets_category(auth_client: TestClient, setup: dict) -> None:
    task = create_task(
        auth_client, section=setup["section"]["id"], status="done", due_date="2026-12-10"
    )
    assert task["category_id"] == setup["learning"]
    assert task["section_id"] == setup["section"]["id"]
    assert task["completed_at"] is not None
    assert task["due_date"] == "2026-12-10"


@pytest.mark.parametrize(
    "body",
    [
        {"title": ""},
        {"title": "x" * 201},
        {"title": "t", "status": "started"},
        {"title": "t", "priority": "urgent"},
        {"title": "t", "due_date": "2026-13-01"},
        {"title": "t", "description": "x" * 2001},
        {"title": "t", "notes": "x" * 50001},
    ],
)
def test_create_task_validation(auth_client: TestClient, setup: dict, body: dict) -> None:
    response = auth_client.post(f"{API}/categories/{setup['learning']}/tasks", json=body)
    assert error_code(response, 422) == "validation_error"


def test_limits_are_inclusive(auth_client: TestClient, setup: dict) -> None:
    create_task(
        auth_client,
        category=setup["work"],
        title="x" * 200,
        description="d" * 2000,
        notes="n" * 50000,
    )


def test_get_task_includes_notes(auth_client: TestClient, setup: dict) -> None:
    task = create_task(auth_client, category=setup["work"], notes="- Future is like a Promise")
    full = ok(auth_client.get(f"{API}/tasks/{task['id']}"))
    assert full["notes"] == "- Future is like a Promise"
    assert "description" in full


def test_patch_status_sets_and_clears_completed_at(auth_client: TestClient, setup: dict) -> None:
    task = create_task(auth_client, section=setup["section"]["id"])
    done = ok(auth_client.patch(f"{API}/tasks/{task['id']}", json={"status": "done"}))
    assert done["task"]["completed_at"] is not None
    first_completed = done["task"]["completed_at"]
    # Saving "done" again keeps the original completion time.
    again = ok(auth_client.patch(f"{API}/tasks/{task['id']}", json={"status": "done"}))
    assert again["task"]["completed_at"] == first_completed
    reopened = ok(auth_client.patch(f"{API}/tasks/{task['id']}", json={"status": "in_progress"}))
    assert reopened["task"]["completed_at"] is None


def test_patch_returns_parent_progress(auth_client: TestClient, setup: dict) -> None:
    task = create_task(auth_client, section=setup["section"]["id"])
    create_task(auth_client, section=setup["section"]["id"])
    create_task(auth_client, category=setup["work"])
    result = ok(auth_client.patch(f"{API}/tasks/{task['id']}", json={"status": "done"}))
    progress = result["progress"]
    assert progress["section"] == {
        "id": setup["section"]["id"],
        "done": 1,
        "total": 2,
        "percent": 50,
    }
    assert progress["phase"] == {"id": setup["phase"]["id"], "done": 1, "total": 2, "percent": 50}
    assert progress["category"] == {"id": setup["learning"], "done": 1, "total": 2, "percent": 50}
    assert progress["project"] == {
        "id": setup["project"]["id"],
        "done": 1,
        "total": 3,
        "percent": 33,
    }


def test_patch_direct_task_has_no_section_or_phase_progress(
    auth_client: TestClient, setup: dict
) -> None:
    task = create_task(auth_client, category=setup["work"])
    result = ok(
        auth_client.patch(
            f"{API}/tasks/{task['id']}", json={"title": "Renamed", "priority": "high"}
        )
    )
    assert result["task"]["title"] == "Renamed"
    assert result["task"]["priority"] == "high"
    assert result["progress"]["section"] is None
    assert result["progress"]["phase"] is None


def test_patch_can_clear_optional_fields(auth_client: TestClient, setup: dict) -> None:
    task = create_task(auth_client, category=setup["work"], due_date="2026-12-01", notes="n")
    result = ok(
        auth_client.patch(f"{API}/tasks/{task['id']}", json={"due_date": None, "notes": None})
    )
    assert result["task"]["due_date"] is None
    assert result["task"]["notes"] is None


def test_patch_validation(auth_client: TestClient, setup: dict) -> None:
    task = create_task(auth_client, category=setup["work"])
    for body in (
        {"status": None},
        {"title": None},
        {"title": " "},
        {"priority": "x"},
        {"category_id": setup["learning"]},
    ):
        assert (
            error_code(auth_client.patch(f"{API}/tasks/{task['id']}", json=body), 422)
            == "validation_error"
        )


def test_task_not_found(auth_client: TestClient) -> None:
    assert error_code(auth_client.get(f"{API}/tasks/{MISSING_ID}"), 404) == "not_found"
    assert (
        error_code(auth_client.patch(f"{API}/tasks/{MISSING_ID}", json={"title": "x"}), 404)
        == "not_found"
    )
    assert error_code(auth_client.delete(f"{API}/tasks/{MISSING_ID}"), 404) == "not_found"
    assert (
        error_code(
            auth_client.post(f"{API}/categories/{MISSING_ID}/tasks", json={"title": "x"}), 404
        )
        == "not_found"
    )
    assert (
        error_code(auth_client.post(f"{API}/sections/{MISSING_ID}/tasks", json={"title": "x"}), 404)
        == "not_found"
    )
    body = {"category_id": MISSING_ID, "section_id": None}
    assert (
        error_code(auth_client.post(f"{API}/tasks/{MISSING_ID}/move", json=body), 404)
        == "not_found"
    )


def test_delete_task_renumbers_siblings(auth_client: TestClient, setup: dict) -> None:
    a, b, c = (create_task(auth_client, category=setup["work"], title=t) for t in "abc")
    ok(auth_client.delete(f"{API}/tasks/{a['id']}"), 204)
    assert ok(auth_client.get(f"{API}/tasks/{b['id']}"))["position"] == 0
    assert ok(auth_client.get(f"{API}/tasks/{c['id']}"))["position"] == 1


def test_move_task_to_section_of_other_category(auth_client: TestClient, setup: dict) -> None:
    first = create_task(auth_client, section=setup["section"]["id"], title="existing")
    task = create_task(auth_client, category=setup["work"])
    body = {"category_id": setup["learning"], "section_id": setup["section"]["id"], "position": 0}
    moved = ok(auth_client.post(f"{API}/tasks/{task['id']}/move", json=body))
    assert (moved["category_id"], moved["section_id"], moved["position"]) == (
        setup["learning"],
        setup["section"]["id"],
        0,
    )
    assert ok(auth_client.get(f"{API}/tasks/{first['id']}"))["position"] == 1


def test_move_task_out_of_section_to_end(auth_client: TestClient, setup: dict) -> None:
    create_task(auth_client, category=setup["learning"])
    task = create_task(auth_client, section=setup["section"]["id"])
    body = {"category_id": setup["learning"], "section_id": None}
    moved = ok(auth_client.post(f"{API}/tasks/{task['id']}/move", json=body))
    assert moved["section_id"] is None
    assert moved["position"] == 1


def test_move_rejects_section_of_other_category(auth_client: TestClient, setup: dict) -> None:
    task = create_task(auth_client, category=setup["learning"])
    body = {"category_id": setup["work"], "section_id": setup["section"]["id"]}
    assert (
        error_code(auth_client.post(f"{API}/tasks/{task['id']}/move", json=body), 422)
        == "invalid_move_target"
    )


def test_move_rejects_other_project(auth_client: TestClient, setup: dict) -> None:
    other = create_project(auth_client, "Other")
    task = create_task(auth_client, category=setup["work"])
    body = {"category_id": other["categories"][0]["id"], "section_id": None}
    assert (
        error_code(auth_client.post(f"{API}/tasks/{task['id']}/move", json=body), 422)
        == "invalid_move_target"
    )
    body = {"category_id": MISSING_ID, "section_id": None}
    assert (
        error_code(auth_client.post(f"{API}/tasks/{task['id']}/move", json=body), 422)
        == "invalid_move_target"
    )


def test_move_rejects_negative_position(auth_client: TestClient, setup: dict) -> None:
    task = create_task(auth_client, category=setup["work"])
    body = {"category_id": setup["work"], "section_id": None, "position": -1}
    assert (
        error_code(auth_client.post(f"{API}/tasks/{task['id']}/move", json=body), 422)
        == "validation_error"
    )


def test_section_must_belong_to_category_rule(
    db: Session, auth_client: TestClient, setup: dict
) -> None:
    """Document 3 service rule, checked directly on the service."""
    import uuid

    section_id = uuid.UUID(setup["section"]["id"])
    assert service.section_belongs_to_category(db, section_id, uuid.UUID(setup["learning"]))
    assert not service.section_belongs_to_category(db, section_id, uuid.UUID(setup["work"]))
    assert not service.section_belongs_to_category(
        db, uuid.UUID(MISSING_ID), uuid.UUID(setup["work"])
    )


def test_reorder_tasks_in_category_and_section(auth_client: TestClient, setup: dict) -> None:
    a, b = (create_task(auth_client, category=setup["work"], title=t) for t in "ab")
    body = {"category_id": setup["work"], "section_id": None, "ids": [b["id"], a["id"]]}
    ok(auth_client.put(f"{API}/tasks/order", json=body), 204)
    assert ok(auth_client.get(f"{API}/tasks/{b['id']}"))["position"] == 0

    sid = setup["section"]["id"]
    c, d = (create_task(auth_client, section=sid, title=t) for t in "cd")
    body = {"category_id": setup["learning"], "section_id": sid, "ids": [d["id"], c["id"]]}
    ok(auth_client.put(f"{API}/tasks/order", json=body), 204)
    assert ok(auth_client.get(f"{API}/tasks/{d['id']}"))["position"] == 0


def test_reorder_tasks_rejects_wrong_ids_and_parent(auth_client: TestClient, setup: dict) -> None:
    a = create_task(auth_client, category=setup["work"])
    in_section = create_task(auth_client, section=setup["section"]["id"])
    # The section task is not a direct task of the category.
    body = {"category_id": setup["learning"], "section_id": None, "ids": [in_section["id"]]}
    assert error_code(auth_client.put(f"{API}/tasks/order", json=body), 422) == "invalid_order"
    body = {"category_id": setup["work"], "section_id": setup["section"]["id"], "ids": [a["id"]]}
    assert error_code(auth_client.put(f"{API}/tasks/order", json=body), 422) == "invalid_order"
    body = {"category_id": MISSING_ID, "section_id": None, "ids": []}
    assert error_code(auth_client.put(f"{API}/tasks/order", json=body), 404) == "not_found"


def test_timestamps_are_utc(auth_client: TestClient, setup: dict) -> None:
    task = create_task(auth_client, category=setup["work"], status="done")
    full = ok(auth_client.get(f"{API}/tasks/{task['id']}"))
    for key in ("created_at", "updated_at", "completed_at"):
        assert full[key].endswith("Z"), full[key]
