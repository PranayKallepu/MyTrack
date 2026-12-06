import uuid
from collections.abc import Sequence

from app.core.errors import InvalidOrder


def check_full_order(current_ids: Sequence[uuid.UUID], new_ids: Sequence[uuid.UUID]) -> None:
    """A reorder request must list exactly the parent's current children, each once."""
    if len(new_ids) != len(set(new_ids)) or set(new_ids) != set(current_ids):
        raise InvalidOrder(
            "The order must list every item of this parent exactly once.",
            details=[{"field": "ids", "issue": "must match the current items exactly"}],
        )
