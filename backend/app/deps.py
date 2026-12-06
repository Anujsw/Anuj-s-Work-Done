from datetime import datetime, timezone
from typing import Optional

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import ActivityLog, AdminSession, AdminUser
from app.security import hash_token, verify_signed_cookie


def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "").strip()
    if forwarded:
        return forwarded.split(",")[0].strip()[:64]
    if request.client and request.client.host:
        return request.client.host[:64]
    return "unknown"


def get_current_admin(
    request: Request,
    db: Session = Depends(get_db),
) -> AdminUser:
    settings = get_settings()
    cookie_val = request.cookies.get(settings.SESSION_COOKIE_NAME)
    if not cookie_val:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    raw_token = verify_signed_cookie(cookie_val)
    if not raw_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid session",
        )

    token_hash = hash_token(raw_token)
    now = datetime.now(timezone.utc)

    session_row = db.scalar(
        select(AdminSession).where(
            AdminSession.token_hash == token_hash,
            AdminSession.revoked_at.is_(None),
        )
    )
    if not session_row:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired or revoked",
        )

    expires_at = session_row.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= now:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired",
        )

    admin = db.get(AdminUser, session_row.admin_id)
    if not admin or not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Administrator account unavailable",
        )

    request.state.admin_session_id = session_row.id
    return admin


def log_activity(
    db: Session,
    *,
    admin: Optional[AdminUser],
    action: str,
    entity_type: str,
    entity_id: Optional[int] = None,
    entity_name: str = "",
    details: Optional[dict] = None,
    ip_address: str = "",
    admin_email_override: str = "",
) -> None:
    entry = ActivityLog(
        admin_id=admin.id if admin else None,
        admin_email=admin.email if admin else admin_email_override,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        entity_name=entity_name[:200],
        details=details or {},
        ip_address=ip_address[:64],
    )
    db.add(entry)

