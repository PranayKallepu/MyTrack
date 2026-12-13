"""Read-only counting queries. Progress is never stored (document 3, DB3)."""

import uuid
from dataclasses import dataclass

from sqlalchemy import bindparam, text
from sqlalchemy.orm import Session

# One round trip for a whole project (document 3). GROUPING(...) tells the levels apart:
# bits are category=4, phase=2, section=1, set when that column is rolled up.
_TREE_SELECT = """
    SELECT
      t.category_id,
      s.phase_id,
      t.section_id,
      GROUPING(t.category_id, s.phase_id, t.section_id) AS level,
      COUNT(*) AS total,
      COUNT(*) FILTER (WHERE t.status = 'done') AS done
    FROM tasks t
    JOIN categories c ON c.id = t.category_id
    LEFT JOIN sections s ON s.id = t.section_id
"""
_TREE_GROUPING = """
    GROUP BY GROUPING SETS (
      (t.category_id),
      (t.category_id, s.phase_id),
      (t.category_id, s.phase_id, t.section_id),
      ()
    )
"""
_TREE_SQL = text(_TREE_SELECT + "    WHERE c.project_id = :project_id" + _TREE_GROUPING)
# Same rows for one category (standalone categories have no project to scope by).
_CATEGORY_TREE_SQL = text(_TREE_SELECT + "    WHERE c.id = :category_id" + _TREE_GROUPING)

LEVEL_SECTION = 0
LEVEL_PHASE = 1
LEVEL_CATEGORY = 3
LEVEL_PROJECT = 7

_PROJECT_TOTALS_SQL = text("""
    SELECT c.project_id, COUNT(*) AS total, COUNT(*) FILTER (WHERE t.status = 'done') AS done
    FROM tasks t
    JOIN categories c ON c.id = t.category_id
    WHERE c.project_id IN :project_ids
    GROUP BY c.project_id
""").bindparams(bindparam("project_ids", expanding=True))

_CATEGORY_TOTALS_SQL = text("""
    SELECT category_id, COUNT(*) AS total, COUNT(*) FILTER (WHERE status = 'done') AS done
    FROM tasks
    WHERE category_id IN :category_ids
    GROUP BY category_id
""").bindparams(bindparam("category_ids", expanding=True))

_SECTION_SQL = text("""
    SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status = 'done') AS done
    FROM tasks WHERE section_id = :id
""")

_PHASE_SQL = text("""
    SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE t.status = 'done') AS done
    FROM tasks t JOIN sections s ON s.id = t.section_id
    WHERE s.phase_id = :id
""")

_CATEGORY_SQL = text("""
    SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status = 'done') AS done
    FROM tasks WHERE category_id = :id
""")


@dataclass(frozen=True)
class TreeRow:
    level: int
    category_id: uuid.UUID | None
    phase_id: uuid.UUID | None
    section_id: uuid.UUID | None
    done: int
    total: int


def project_tree_rows(db: Session, project_id: uuid.UUID) -> list[TreeRow]:
    return _tree_rows(db, _TREE_SQL, {"project_id": project_id})


def category_tree_rows(db: Session, category_id: uuid.UUID) -> list[TreeRow]:
    return _tree_rows(db, _CATEGORY_TREE_SQL, {"category_id": category_id})


def _tree_rows(db: Session, sql: object, params: dict[str, uuid.UUID]) -> list[TreeRow]:
    rows = db.execute(sql, params).mappings()  # type: ignore[call-overload]
    return [
        TreeRow(
            level=row["level"],
            category_id=row["category_id"],
            phase_id=row["phase_id"],
            section_id=row["section_id"],
            done=row["done"],
            total=row["total"],
        )
        for row in rows
    ]


def project_totals(db: Session, project_ids: list[uuid.UUID]) -> dict[uuid.UUID, tuple[int, int]]:
    if not project_ids:
        return {}
    rows = db.execute(_PROJECT_TOTALS_SQL, {"project_ids": project_ids}).mappings()
    return {row["project_id"]: (row["done"], row["total"]) for row in rows}


def category_totals(db: Session, category_ids: list[uuid.UUID]) -> dict[uuid.UUID, tuple[int, int]]:
    if not category_ids:
        return {}
    rows = db.execute(_CATEGORY_TOTALS_SQL, {"category_ids": category_ids}).mappings()
    return {row["category_id"]: (row["done"], row["total"]) for row in rows}


def _counts(db: Session, sql: object, container_id: uuid.UUID) -> tuple[int, int]:
    row = db.execute(sql, {"id": container_id}).mappings().one()  # type: ignore[call-overload]
    return row["done"], row["total"]


def section_counts(db: Session, section_id: uuid.UUID) -> tuple[int, int]:
    return _counts(db, _SECTION_SQL, section_id)


def phase_counts(db: Session, phase_id: uuid.UUID) -> tuple[int, int]:
    return _counts(db, _PHASE_SQL, phase_id)


def category_counts(db: Session, category_id: uuid.UUID) -> tuple[int, int]:
    return _counts(db, _CATEGORY_SQL, category_id)
