import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Ensure isolated test DB & media directory before importing app modules
TEST_DIR = Path(__file__).resolve().parent / ".tmp_test_data"
TEST_DIR.mkdir(parents=True, exist_ok=True)
os.environ["DATABASE_URL"] = f"sqlite:///{(TEST_DIR / 'test.db').as_posix()}"
os.environ["LOCAL_STORAGE_DIR"] = str(TEST_DIR / "media")
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-suite-only-123456"
os.environ["ADMIN_EMAIL"] = "anuj@example.com"
os.environ["ADMIN_PASSWORD"] = "StrongTestPass!2026"
os.environ["ADMIN_NAME"] = "Anuj Sanjay Wadnere"

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.config import get_settings  # noqa: E402
from app.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.security import login_rate_limiter, recovery_rate_limiter  # noqa: E402

get_settings.cache_clear()


@pytest.fixture(autouse=True)
def reset_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    login_rate_limiter._buckets.clear()
    recovery_rate_limiter._buckets.clear()
    yield


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c

