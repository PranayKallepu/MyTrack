import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.errors import Conflict
from app.modules.auth import service
from tests.conftest import TEST_EMAIL, TEST_PASSWORD

LOGIN = "/api/v1/auth/login"


def test_login_success_sets_httponly_cookie(client: TestClient, db: Session) -> None:
    service.create_user(db, TEST_EMAIL, TEST_PASSWORD)
    response = client.post(LOGIN, json={"email": TEST_EMAIL, "password": TEST_PASSWORD})
    assert response.status_code == 200
    assert response.json()["email"] == TEST_EMAIL
    assert "password_hash" not in response.json()
    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie
    assert "samesite=lax" in cookie


def test_login_email_is_case_insensitive(client: TestClient, db: Session) -> None:
    service.create_user(db, TEST_EMAIL, TEST_PASSWORD)
    response = client.post(LOGIN, json={"email": "  Owner@Example.com ", "password": TEST_PASSWORD})
    assert response.status_code == 200


def test_login_wrong_password(client: TestClient, db: Session) -> None:
    service.create_user(db, TEST_EMAIL, TEST_PASSWORD)
    response = client.post(LOGIN, json={"email": TEST_EMAIL, "password": "wrong"})
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"
    assert "set-cookie" not in response.headers


def test_login_unknown_email(client: TestClient) -> None:
    response = client.post(LOGIN, json={"email": "nobody@example.com", "password": "x"})
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"


def test_login_missing_fields_is_422_in_shared_shape(client: TestClient) -> None:
    response = client.post(LOGIN, json={"email": TEST_EMAIL})
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert error["details"][0]["field"] == "password"


def test_protected_route_without_cookie_is_401(client: TestClient) -> None:
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


def test_protected_route_with_forged_cookie_is_401(client: TestClient) -> None:
    client.cookies.set("mytrack_session", "not-a-jwt")
    assert client.get("/api/v1/auth/me").status_code == 401


def test_me_returns_logged_in_user(auth_client: TestClient) -> None:
    response = auth_client.get("/api/v1/auth/me")
    assert response.status_code == 200
    assert response.json()["email"] == TEST_EMAIL


def test_logout_clears_session(auth_client: TestClient) -> None:
    assert auth_client.post("/api/v1/auth/logout").status_code == 204
    assert auth_client.get("/api/v1/auth/me").status_code == 401


def test_password_is_stored_hashed(db: Session) -> None:
    user = service.create_user(db, TEST_EMAIL, TEST_PASSWORD)
    assert user.password_hash != TEST_PASSWORD
    assert user.password_hash.startswith("$argon2")


def test_create_user_twice_conflicts(db: Session) -> None:
    service.create_user(db, TEST_EMAIL, TEST_PASSWORD)
    with pytest.raises(Conflict) as caught:
        service.create_user(db, TEST_EMAIL, "another password")
    assert caught.value.code == "email_taken"
