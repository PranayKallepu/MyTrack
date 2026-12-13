from fastapi.testclient import TestClient

from tests.helpers import (
    API,
    MISSING_ID,
    category_id,
    create_phase,
    create_project,
    create_section,
    error_code,
    ok,
)


def _learning(client: TestClient) -> str:
    return category_id(create_project(client), "Learning")


def test_requires_login(client: TestClient) -> None:
    assert (
        error_code(client.post(f"{API}/categories/{MISSING_ID}/phases", json={"name": "x"}), 401)
        == "not_authenticated"
    )
    assert error_code(client.delete(f"{API}/sections/{MISSING_ID}"), 401) == "not_authenticated"


def test_phase_crud_and_order(auth_client: TestClient) -> None:
    learning = _learning(auth_client)
    p1 = create_phase(auth_client, learning, "Phase 1")
    p2 = create_phase(auth_client, learning, "Phase 2")
    assert (p1["position"], p2["position"]) == (0, 1)
    assert p1["category_id"] == learning
    renamed = ok(auth_client.patch(f"{API}/phases/{p1['id']}", json={"name": "Fundamentals"}))
    assert renamed["name"] == "Fundamentals"
    ok(
        auth_client.put(
            f"{API}/categories/{learning}/phases/order", json={"ids": [p2["id"], p1["id"]]}
        ),
        204,
    )
    tree = ok(auth_client.get(f"{API}/projects/{_project_of(auth_client, learning)}/tree"))
    phases = next(c for c in tree["categories"] if c["id"] == learning)["phases"]
    assert [p["id"] for p in phases] == [p2["id"], p1["id"]]
    ok(auth_client.delete(f"{API}/phases/{p1['id']}"), 204)
    assert error_code(auth_client.delete(f"{API}/phases/{p1['id']}"), 404) == "not_found"


def _project_of(client: TestClient, category: str) -> str:
    for project in ok(client.get(f"{API}/projects")):
        cats = ok(client.get(f"{API}/projects/{project['id']}/categories"))
        if any(c["id"] == category for c in cats):
            return project["id"]
    raise AssertionError("category not found")


def test_section_crud_and_order(auth_client: TestClient) -> None:
    phase = create_phase(auth_client, _learning(auth_client))
    s1 = create_section(auth_client, phase["id"], "Dart basics")
    s2 = create_section(auth_client, phase["id"], "Widgets")
    assert (s1["position"], s2["position"], s1["phase_id"]) == (0, 1, phase["id"])
    assert (
        ok(auth_client.patch(f"{API}/sections/{s2['id']}", json={"name": "Flutter widgets"}))[
            "name"
        ]
        == "Flutter widgets"
    )
    ok(
        auth_client.put(
            f"{API}/phases/{phase['id']}/sections/order", json={"ids": [s2["id"], s1["id"]]}
        ),
        204,
    )
    ok(auth_client.delete(f"{API}/sections/{s1['id']}"), 204)
    assert (
        error_code(auth_client.patch(f"{API}/sections/{s1['id']}", json={"name": "x"}), 404)
        == "not_found"
    )


def test_hierarchy_validation(auth_client: TestClient) -> None:
    learning = _learning(auth_client)
    phase = create_phase(auth_client, learning)
    assert (
        error_code(auth_client.post(f"{API}/categories/{learning}/phases", json={"name": ""}), 422)
        == "validation_error"
    )
    assert (
        error_code(
            auth_client.post(f"{API}/phases/{phase['id']}/sections", json={"name": "x" * 121}), 422
        )
        == "validation_error"
    )
    assert (
        error_code(auth_client.patch(f"{API}/phases/{phase['id']}", json={"name": None}), 422)
        == "validation_error"
    )


def test_hierarchy_not_found(auth_client: TestClient) -> None:
    assert (
        error_code(
            auth_client.post(f"{API}/categories/{MISSING_ID}/phases", json={"name": "x"}), 404
        )
        == "not_found"
    )
    assert (
        error_code(auth_client.post(f"{API}/phases/{MISSING_ID}/sections", json={"name": "x"}), 404)
        == "not_found"
    )
    assert (
        error_code(
            auth_client.put(f"{API}/categories/{MISSING_ID}/phases/order", json={"ids": []}), 404
        )
        == "not_found"
    )
    assert (
        error_code(
            auth_client.put(f"{API}/phases/{MISSING_ID}/sections/order", json={"ids": []}), 404
        )
        == "not_found"
    )


def test_reorder_rejects_wrong_ids(auth_client: TestClient) -> None:
    learning = _learning(auth_client)
    phase = create_phase(auth_client, learning)
    create_phase(auth_client, learning, "Phase 2")
    section = create_section(auth_client, phase["id"])
    assert (
        error_code(
            auth_client.put(
                f"{API}/categories/{learning}/phases/order", json={"ids": [phase["id"]]}
            ),
            422,
        )
        == "invalid_order"
    )
    assert (
        error_code(
            auth_client.put(
                f"{API}/phases/{phase['id']}/sections/order",
                json={"ids": [section["id"], section["id"]]},
            ),
            422,
        )
        == "invalid_order"
    )


def test_delete_phase_cascades_to_sections_and_tasks(auth_client: TestClient) -> None:
    phase = create_phase(auth_client, _learning(auth_client))
    section = create_section(auth_client, phase["id"])
    task = ok(auth_client.post(f"{API}/sections/{section['id']}/tasks", json={"title": "t"}), 201)
    ok(auth_client.delete(f"{API}/phases/{phase['id']}"), 204)
    assert error_code(auth_client.get(f"{API}/tasks/{task['id']}"), 404) == "not_found"


def test_not_found_messages_use_ui_terms(auth_client: TestClient) -> None:
    """The UI swaps the words: code `phase` is shown as "Section", code `section` as "Phase"."""
    phase = auth_client.delete(f"{API}/phases/{MISSING_ID}")
    section = auth_client.delete(f"{API}/sections/{MISSING_ID}")
    assert phase.json()["error"]["message"] == "This section no longer exists."
    assert section.json()["error"]["message"] == "This phase no longer exists."
