"""Test fixtures: a real PostgreSQL test database, rebuilt with Alembic once per run and
emptied before every test so tests are independent."""

import os
from collections.abc import Iterator

# TestClient talks plain http, so the session cookie must not be marked Secure in tests.
os.environ["COOKIE_SECURE"] = "false"

import pytest
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from alembic import command
from app.core.config import BACKEND_DIR, get_settings
from app.core.db import CONNECT_ARGS, get_db
from app.main import create_app
from app.models import metadata
from app.modules.auth import service as auth_service

TEST_EMAIL = "owner@example.com"
TEST_PASSWORD = "correct horse battery"


@pytest.fixture(scope="session")
def engine() -> Iterator[Engine]:
    url = get_settings().test_database_url
    if not url:
        pytest.exit("TEST_DATABASE_URL is not set (see backend/.env.example).", returncode=2)
    if url == get_settings().database_url:
        pytest.exit("TEST_DATABASE_URL must differ from DATABASE_URL.", returncode=2)
    test_engine = create_engine(url, connect_args=CONNECT_ARGS)
    with test_engine.begin() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.attributes["database_url"] = url
    command.upgrade(config, "head")
    yield test_engine
    test_engine.dispose()


@pytest.fixture
def db(engine: Engine) -> Iterator[Session]:
    tables = ", ".join(t.name for t in metadata.sorted_tables)
    with engine.begin() as conn:
        conn.execute(text(f"TRUNCATE {tables} CASCADE"))
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    with factory() as session:
        yield session


@pytest.fixture
def client(db: Session) -> Iterator[TestClient]:
    app = create_app()

    def _get_test_db() -> Iterator[Session]:
        yield db

    app.dependency_overrides[get_db] = _get_test_db
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def auth_client(client: TestClient, db: Session) -> TestClient:
    auth_service.create_user(db, TEST_EMAIL, TEST_PASSWORD)
    response = client.post(
        "/api/v1/auth/login", json={"email": TEST_EMAIL, "password": TEST_PASSWORD}
    )
    assert response.status_code == 200
    return client
