import pytest

from app.modules.progress.service import calculate


def test_empty_group_is_zero_of_zero() -> None:
    assert calculate(0, 0).model_dump() == {"done": 0, "total": 0, "percent": 0}


def test_none_done() -> None:
    assert calculate(0, 5).percent == 0


def test_all_done() -> None:
    assert calculate(7, 7).percent == 100


@pytest.mark.parametrize(
    ("done", "total", "percent"),
    [(1, 3, 33), (2, 3, 66), (5, 6, 83), (41, 66, 62), (11, 22, 50), (199, 200, 99), (1, 1000, 0)],
)
def test_rounds_down(done: int, total: int, percent: int) -> None:
    assert calculate(done, total).percent == percent
