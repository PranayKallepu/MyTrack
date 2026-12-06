from fastapi.testclient import TestClient

from tests.helpers import API, MISSING_ID, category_id, create_project, error_code, ok


def test_requires_login(client: TestClient) -> None:
    assert (
        error_code(client.get(f"{API}/projects/{MISSING_ID}/categories"), 401)
        == "not_authenticated"
    )
    assert error_code(client.delete(f"{API}/categories/{MISSING_ID}"), 401) == "not_authenticated"


def test_list_categories_in_order_with_progress(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    cats = ok(auth_client.get(f"{API}/projects/{project['id']}/categories"))
    assert [c["name"] for c in cats] == ["Work", "Bugs", "Learning"]
    assert cats[0]["progress"] == {"done": 0, "total": 0, "percent": 0}


def test_create_category_appends(auth_client: TestClient) -> None:
    pid = create_project(auth_client)["id"]
    created = ok(auth_client.post(f"{API}/projects/{pid}/categories", json={"name": "Infra"}), 201)
    assert created["position"] == 3
    assert created["project_id"] == pid


def test_category_name_unique_ignoring_case(auth_client: TestClient) -> None:
    pid = create_project(auth_client)["id"]
    response = auth_client.post(f"{API}/projects/{pid}/categories", json={"name": "bugs"})
    assert error_code(response, 409) == "category_name_taken"
    assert response.json()["error"]["details"] == [{"field": "name", "issue": "duplicate"}]


def test_same_category_name_allowed_in_other_project(auth_client: TestClient) -> None:
    other = create_project(auth_client, "Other")["id"]
    create_project(auth_client, "First")
    ok(auth_client.post(f"{API}/projects/{other}/categories", json={"name": "Infra"}), 201)


def test_rename_category(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    work = category_id(project, "Work")
    assert ok(auth_client.patch(f"{API}/categories/{work}", json={"name": "Job"}))["name"] == "Job"
    # Renaming to its own name with different case is not a conflict.
    assert ok(auth_client.patch(f"{API}/categories/{work}", json={"name": "JOB"}))["name"] == "JOB"
    response = auth_client.patch(f"{API}/categories/{work}", json={"name": "Learning"})
    assert error_code(response, 409) == "category_name_taken"


def test_category_validation(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    pid, work = project["id"], category_id(project, "Work")
    assert (
        error_code(
            auth_client.post(f"{API}/projects/{pid}/categories", json={"name": "x" * 81}), 422
        )
        == "validation_error"
    )
    assert (
        error_code(auth_client.post(f"{API}/projects/{pid}/categories", json={"name": " "}), 422)
        == "validation_error"
    )
    assert (
        error_code(auth_client.patch(f"{API}/categories/{work}", json={"name": None}), 422)
        == "validation_error"
    )


def test_category_not_found(auth_client: TestClient) -> None:
    assert (
        error_code(auth_client.get(f"{API}/projects/{MISSING_ID}/categories"), 404) == "not_found"
    )
    assert (
        error_code(
            auth_client.post(f"{API}/projects/{MISSING_ID}/categories", json={"name": "x"}), 404
        )
        == "not_found"
    )
    assert (
        error_code(auth_client.patch(f"{API}/categories/{MISSING_ID}", json={"name": "x"}), 404)
        == "not_found"
    )
    assert error_code(auth_client.delete(f"{API}/categories/{MISSING_ID}"), 404) == "not_found"
    assert (
        error_code(
            auth_client.put(f"{API}/projects/{MISSING_ID}/categories/order", json={"ids": []}), 404
        )
        == "not_found"
    )


def test_delete_category_cascades_to_phases_and_tasks(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    learning = category_id(project, "Learning")
    phase = ok(auth_client.post(f"{API}/categories/{learning}/phases", json={"name": "P"}), 201)
    section = ok(auth_client.post(f"{API}/phases/{phase['id']}/sections", json={"name": "S"}), 201)
    task = ok(auth_client.post(f"{API}/sections/{section['id']}/tasks", json={"title": "t"}), 201)
    ok(auth_client.delete(f"{API}/categories/{learning}"), 204)
    assert error_code(auth_client.get(f"{API}/tasks/{task['id']}"), 404) == "not_found"
    assert (
        error_code(auth_client.patch(f"{API}/phases/{phase['id']}", json={"name": "x"}), 404)
        == "not_found"
    )


def test_reorder_categories(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    pid = project["id"]
    ids = [c["id"] for c in project["categories"]]
    new_order = [ids[2], ids[0], ids[1]]
    ok(auth_client.put(f"{API}/projects/{pid}/categories/order", json={"ids": new_order}), 204)
    cats = ok(auth_client.get(f"{API}/projects/{pid}/categories"))
    assert [c["id"] for c in cats] == new_order
    assert [c["position"] for c in cats] == [0, 1, 2]


def test_reorder_categories_rejects_foreign_ids(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    other = create_project(auth_client, "Other")
    ids = [
        project["categories"][0]["id"],
        project["categories"][1]["id"],
        other["categories"][0]["id"],
    ]
    response = auth_client.put(
        f"{API}/projects/{project['id']}/categories/order", json={"ids": ids}
    )
    assert error_code(response, 422) == "invalid_order"
