"""Progress through the API compared with hand-counted data: the worked example in
document 5 (Learning: 2 direct tasks with 1 done, Phase 1 10 tasks with 8 done,
Phase 2 10 tasks with 2 done => 11 / 22 = 50%)."""

from fastapi.testclient import TestClient

from tests.helpers import (
    API,
    category_id,
    create_phase,
    create_project,
    create_section,
    create_task,
    error_code,
    ok,
)


def _tasks(client: TestClient, done: int, total: int, **parent: str) -> None:
    for i in range(total):
        create_task(client, title=f"t{i}", status="done" if i < done else "in_progress", **parent)


def _build_worked_example(client: TestClient) -> dict:
    project = create_project(client, "VSP Phone Onboarding")
    learning = category_id(project, "Learning")
    _tasks(client, 1, 2, category=learning)
    phase1 = create_phase(client, learning, "Phase 1: Fundamentals")
    dart = create_section(client, phase1["id"], "Dart basics")
    widgets = create_section(client, phase1["id"], "Flutter widgets")
    _tasks(client, 4, 4, section=dart["id"])
    _tasks(client, 4, 6, section=widgets["id"])
    phase2 = create_phase(client, learning, "Phase 2: VoIP concepts")
    voip = create_section(client, phase2["id"], "SIP")
    _tasks(client, 2, 10, section=voip["id"])
    work = category_id(project, "Work")
    _tasks(client, 0, 3, category=work)
    return {
        "project": project,
        "learning": learning,
        "phase1": phase1,
        "phase2": phase2,
        "dart": dart,
        "widgets": widgets,
        "work": work,
    }


def test_tree_matches_worked_example(auth_client: TestClient) -> None:
    ids = _build_worked_example(auth_client)
    tree = ok(auth_client.get(f"{API}/projects/{ids['project']['id']}/tree"))

    assert tree["progress"] == {"done": 11, "total": 25, "percent": 44}
    cats = {c["name"]: c for c in tree["categories"]}
    assert [c["name"] for c in tree["categories"]] == ["Work", "Bugs", "Learning"]
    learning = cats["Learning"]
    assert learning["progress"] == {"done": 11, "total": 22, "percent": 50}
    assert len(learning["tasks"]) == 2
    phases = {p["name"]: p for p in learning["phases"]}
    assert phases["Phase 1: Fundamentals"]["progress"] == {"done": 8, "total": 10, "percent": 80}
    assert phases["Phase 2: VoIP concepts"]["progress"] == {"done": 2, "total": 10, "percent": 20}
    sections = {s["name"]: s for s in phases["Phase 1: Fundamentals"]["sections"]}
    assert sections["Dart basics"]["progress"] == {"done": 4, "total": 4, "percent": 100}
    assert sections["Flutter widgets"]["progress"] == {"done": 4, "total": 6, "percent": 66}
    assert len(sections["Flutter widgets"]["tasks"]) == 6
    # Empty category: 0 / 0, not an error.
    assert cats["Bugs"]["progress"] == {"done": 0, "total": 0, "percent": 0}
    assert cats["Work"]["progress"] == {"done": 0, "total": 3, "percent": 0}


def test_tree_tasks_leave_out_description_and_notes(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    create_task(auth_client, category=category_id(project, "Work"), notes="secret", description="d")
    tree = ok(auth_client.get(f"{API}/projects/{project['id']}/tree"))
    task = tree["categories"][0]["tasks"][0]
    assert "notes" not in task
    assert "description" not in task


def test_empty_phase_and_section_have_empty_progress(auth_client: TestClient) -> None:
    project = create_project(auth_client)
    phase = create_phase(auth_client, category_id(project, "Learning"))
    create_section(auth_client, phase["id"])
    tree = ok(auth_client.get(f"{API}/projects/{project['id']}/tree"))
    learning = tree["categories"][2]
    assert learning["phases"][0]["progress"] == {"done": 0, "total": 0, "percent": 0}
    assert learning["phases"][0]["sections"][0]["progress"]["total"] == 0
    assert tree["progress"] == {"done": 0, "total": 0, "percent": 0}


def test_project_list_progress_and_archive_keeps_it(auth_client: TestClient) -> None:
    ids = _build_worked_example(auth_client)
    pid = ids["project"]["id"]
    listed = ok(auth_client.get(f"{API}/projects"))
    assert listed[0]["progress"] == {"done": 11, "total": 25, "percent": 44}
    ok(auth_client.patch(f"{API}/projects/{pid}", json={"status": "archived"}))
    archived = ok(auth_client.get(f"{API}/projects?status=archived"))
    assert archived[0]["progress"]["percent"] == 44


def test_category_list_progress(auth_client: TestClient) -> None:
    ids = _build_worked_example(auth_client)
    cats = ok(auth_client.get(f"{API}/projects/{ids['project']['id']}/categories"))
    assert {c["name"]: c["progress"]["percent"] for c in cats} == {
        "Work": 0,
        "Bugs": 0,
        "Learning": 50,
    }


def test_tree_requires_login(client: TestClient) -> None:
    assert (
        error_code(client.get(f"{API}/projects/00000000-0000-0000-0000-000000000000/tree"), 401)
        == "not_authenticated"
    )
