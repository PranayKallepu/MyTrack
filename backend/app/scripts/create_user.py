"""Create the single MyTrack user, or reset its password.

    uv run python -m app.scripts.create_user you@example.com
    uv run python -m app.scripts.create_user you@example.com --reset

The password is asked for interactively (or read from MYTRACK_PASSWORD for automation).
"""

import argparse
import getpass
import os
import sys

from app.core.db import get_session_factory
from app.core.errors import AppError
from app.modules.auth import service

MIN_PASSWORD_LENGTH = 8


def _read_password() -> str:
    from_env = os.environ.get("MYTRACK_PASSWORD")
    if from_env:
        return from_env
    first = getpass.getpass("Password: ")
    if first != getpass.getpass("Repeat password: "):
        sys.exit("Passwords do not match.")
    return first


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("email")
    parser.add_argument(
        "--reset", action="store_true", help="change the password of an existing user"
    )
    args = parser.parse_args()

    password = _read_password()
    if len(password) < MIN_PASSWORD_LENGTH:
        sys.exit(f"Password must be at least {MIN_PASSWORD_LENGTH} characters.")

    with get_session_factory()() as db:
        try:
            if args.reset:
                user = service.set_password(db, args.email, password)
                sys.stdout.write(f"Password updated for {user.email}\n")
            else:
                user = service.create_user(db, args.email, password)
                sys.stdout.write(f"Created user {user.email}\n")
        except AppError as exc:
            sys.exit(exc.message)


if __name__ == "__main__":
    main()
