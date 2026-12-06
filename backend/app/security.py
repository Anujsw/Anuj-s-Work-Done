import hashlib
import hmac
import secrets
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from threading import Lock
from typing import Optional

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError, InvalidHashError

from app.config import get_settings

_ph = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=4)


def hash_password(password: str) -> str:
    return _ph.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return _ph.verify(password_hash, password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def password_needs_rehash(password_hash: str) -> bool:
    try:
        return _ph.check_needs_rehash(password_hash)
    except Exception:
        return False


def generate_token(nbytes: int = 32) -> str:
    return secrets.token_urlsafe(nbytes)


def hash_token(raw_token: str) -> str:
    settings = get_settings()
    return hmac.new(
        settings.SECRET_KEY.encode("utf-8"),
        raw_token.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def sign_cookie_value(raw_token: str) -> str:
    settings = get_settings()
    sig = hmac.new(
        settings.SECRET_KEY.encode("utf-8"),
        raw_token.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return f"{raw_token}.{sig}"


def verify_signed_cookie(cookie_value: str) -> Optional[str]:
    if not cookie_value or "." not in cookie_value:
        return None
    raw_token, sig = cookie_value.rsplit(".", 1)
    expected = sign_cookie_value(raw_token).rsplit(".", 1)[1]
    if hmac.compare_digest(sig, expected):
        return raw_token
    return None


def session_expiry(remember_me: bool) -> datetime:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    if remember_me:
        return now + timedelta(days=settings.REMEMBER_SESSION_TTL_DAYS)
    return now + timedelta(hours=settings.SESSION_TTL_HOURS)


class SlidingWindowRateLimiter:
    """Thread-safe sliding window rate limiter for auth endpoints."""

    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check_and_record(self, key: str, max_attempts: int, window_seconds: int) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            q = self._buckets[key]
            while q and q[0] < cutoff:
                q.popleft()
            if len(q) >= max_attempts:
                retry_after = max(1, int(q[0] + window_seconds - now))
                return False, retry_after
            q.append(now)
            return True, 0

    def reset(self, key: str) -> None:
        with self._lock:
            self._buckets.pop(key, None)


login_rate_limiter = SlidingWindowRateLimiter()
recovery_rate_limiter = SlidingWindowRateLimiter()

