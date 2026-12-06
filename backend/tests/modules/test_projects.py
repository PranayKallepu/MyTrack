import pytest
from fastapi.testclient import TestClient

from tests.helpers import API, MISSING_ID, create_project, error_code, ok


def test_requires_login(client: TestClient) -> None:
    assert error_code(client.get(f"{API}/projects"), 401) == "not_authenticated"
    assert (
        error_code(client.post(f"{API}/projects", json={"name": "x"}), 401) == "not_authenticated"
    )


def test_create_project_adds_default_categories(auth_client: TestClient) -> None:
    project = create_project(auth_client, "VSP Phone", description="Learn", color="#6366F1")
    assert project["status"] == "active"
    assert project["color"] == "#6366F1"
    assert [(c["name"], c["position"]) for c in project["categories"]] == [
        ("Work", 0),
        ("Bugs", 1),
        ("Learning", 2),
    ]


def test_create_project_trims_name(auth_client: TestClient) -> None:
    assert create_project(auth_client, "  Spaced  ")["name"] == "Spaced"


@pytest.mark.parametrize(
    "body",
    [
        {"name": ""},
        {"name": "   "},
        {"name": "x" * 121},
        {"name": "ok", "color": "red"},
        {"name": "ok", "color": "#12345"},
        {},
    ],
)
def test_create_project_validation(auth_client: TestClient, body: dict) -> None:
    assert error_code(auth_client.post(f"{API}/projects", json=body), 422) == "validation_error"


def test_list_projects_filters_by_status_and_has_progress(auth_client: TestClient) -> None:
    a = create_project(auth_client, "A")
    b = create_project(auth_client, "B")
    ok(auth_client.patch(f"{API}/projects/{b['id']}", json={"status": "archived"}))
    active = ok(auth_client.get(f"{API}/projects?status=active"))
    assert [p["id"] for p in active] == [a["id"]]
    assert active[0]["progress"] == {"done": 0, "total": 0, "percent": 0}
    archived = ok(auth_client.get(f"{API}/projects?status=archived"))
    assert [p["id"] for p in archived] == [b["id"]]
    assert len(ok(auth_client.get(f"{API}/projects"))) == 2
    assert error_code(auth_client.get(f"{API}/projects?status=bogus"), 422) == "validation_error"


def test_get_update_project(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    pid = project["id"]
    assert ok(auth_client.get(f"{API}/projects/{pid}"))["name"] == "VSP Phone"
    updated = ok(auth_client.patch(f"{API}/projects/{pid}", json={"name": "New", "color": None}))
    assert updated["name"] == "New"
    assert updated["color"] is None
    restored = ok(auth_client.patch(f"{API}/projects/{pid}", json={"status": "archived"}))
    assert restored["status"] == "archived"
    assert (
        ok(auth_client.patch(f"{API}/projects/{pid}", json={"status": "active"}))["status"]
        == "active"
    )


def test_update_project_rejects_null_name_and_unknown_fields(auth_client: TestClient) -> None:
    pid = create_project(auth_client)["id"]
    assert (
        error_code(auth_client.patch(f"{API}/projects/{pid}", json={"name": None}), 422)
        == "validation_error"
    )
    assert (
        error_code(auth_client.patch(f"{API}/projects/{pid}", json={"bogus": 1}), 422)
        == "validation_error"
    )


def test_project_not_found(auth_client: TestClient) -> None:
    assert error_code(auth_client.get(f"{API}/projects/{MISSING_ID}"), 404) == "not_found"
    assert (
        error_code(auth_client.patch(f"{API}/projects/{MISSING_ID}", json={"name": "x"}), 404)
        == "not_found"
    )
    assert error_code(auth_client.delete(f"{API}/projects/{MISSING_ID}"), 404) == "not_found"
    assert error_code(auth_client.get(f"{API}/projects/{MISSING_ID}/tree"), 404) == "not_found"
    assert error_code(auth_client.get(f"{API}/projects/not-a-uuid"), 422) == "validation_error"


def test_delete_project_cascades(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    cat = project["categories"][0]["id"]
    task = ok(auth_client.post(f"{API}/categories/{cat}/tasks", json={"title": "t"}), 201)
    ok(auth_client.delete(f"{API}/projects/{project['id']}"), 204)
    assert error_code(auth_client.get(f"{API}/tasks/{task['id']}"), 404) == "not_found"


def test_reorder_projects(auth_client: TestClient) -> None:
    ids = [create_project(auth_client, n)["id"] for n in ("A", "B", "C")]
    new_order = [ids[2], ids[0], ids[1]]
    ok(auth_client.put(f"{API}/projects/order", json={"ids": new_order}), 204)
    assert [p["id"] for p in ok(auth_client.get(f"{API}/projects?status=active"))] == new_order


@pytest.mark.parametrize("pick", ["missing_one", "duplicate", "extra"])
def test_reorder_projects_must_list_exact_ids(auth_client: TestClient, pick: str) -> None:
    ids = [create_project(auth_client, n)["id"] for n in ("A", "B")]
    bad = {"missing_one": ids[:1], "duplicate": [ids[0], ids[0]], "extra": [*ids, MISSING_ID]}[pick]
    assert (
        error_code(auth_client.put(f"{API}/projects/order", json={"ids": bad}), 422)
        == "invalid_order"
    )
