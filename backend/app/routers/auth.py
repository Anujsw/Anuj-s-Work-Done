import logging
import smtplib
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.deps import get_client_ip, get_current_admin, log_activity
from app.models import AdminSession, AdminUser, PasswordResetToken
from app.schemas import (
    AdminProfileUpdate,
    AdminUserOut,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    ResetPasswordRequest,
)
from app.security import (
    generate_token,
    hash_password,
    hash_token,
    login_rate_limiter,
    password_needs_rehash,
    recovery_rate_limiter,
    session_expiry,
    sign_cookie_value,
    verify_password,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/auth", tags=["auth"])


def _set_session_cookie(response: Response, signed_val: str, expires_at: datetime, remember_me: bool) -> None:
    cfg = get_settings()
    max_age = int((expires_at - datetime.now(timezone.utc)).total_seconds())
    response.set_cookie(
        key=cfg.SESSION_COOKIE_NAME,
        value=signed_val,
        httponly=True,
        secure=cfg.COOKIE_SECURE,
        samesite="lax",
        path="/",
        max_age=max_age if remember_me else None,
    )


@router.post("/login", response_model=AdminUserOut)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    cfg = get_settings()
    ip = get_client_ip(request)
    email = payload.email.strip().lower()
    rate_key = f"{ip}:{email}"

    allowed, retry_after = login_rate_limiter.check_and_record(
        rate_key,
        cfg.LOGIN_RATE_LIMIT_MAX_ATTEMPTS,
        cfg.LOGIN_RATE_LIMIT_WINDOW_SECONDS,
    )
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Too many login attempts. Try again in {retry_after} seconds.",
            headers={"Retry-After": str(retry_after)},
        )

    admin = db.scalar(select(AdminUser).where(AdminUser.email == email))
    now = datetime.now(timezone.utc)

    if admin and admin.locked_until:
        locked_until = (
            admin.locked_until
            if admin.locked_until.tzinfo is not None
            else admin.locked_until.replace(tzinfo=timezone.utc)
        )
        if locked_until > now:
            wait_sec = int((locked_until - now).total_seconds())
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Account temporarily locked. Try again in {max(1, wait_sec)} seconds.",
            )

    if not admin or not admin.is_active or not verify_password(payload.password, admin.password_hash):
        if admin:
            admin.failed_login_attempts += 1
            if admin.failed_login_attempts >= 10:
                admin.locked_until = now + timedelta(minutes=15)
            log_activity(
                db,
                admin=admin,
                action="LOGIN_FAILED",
                entity_type="admin_user",
                entity_id=admin.id,
                entity_name=admin.email,
                ip_address=ip,
            )
            db.commit()
        else:
            log_activity(
                db,
                admin=None,
                admin_email_override=email,
                action="LOGIN_FAILED",
                entity_type="admin_user",
                entity_name=email,
                ip_address=ip,
            )
            db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    login_rate_limiter.reset(rate_key)
    admin.failed_login_attempts = 0
    admin.locked_until = None
    admin.last_login_at = now
    if password_needs_rehash(admin.password_hash):
        admin.password_hash = hash_password(payload.password)

    raw_token = generate_token(32)
    expires_at = session_expiry(payload.remember_me)
    session = AdminSession(
        admin_id=admin.id,
        token_hash=hash_token(raw_token),
        remember_me=payload.remember_me,
        ip_address=ip,
        user_agent=(request.headers.get("user-agent") or "")[:500],
        expires_at=expires_at,
    )
    db.add(session)
    log_activity(
        db,
        admin=admin,
        action="LOGIN_SUCCESS",
        entity_type="admin_user",
        entity_id=admin.id,
        entity_name=admin.email,
        details={"remember_me": payload.remember_me},
        ip_address=ip,
    )
    db.commit()
    db.refresh(admin)

    _set_session_cookie(response, sign_cookie_value(raw_token), expires_at, payload.remember_me)
    return admin


@router.post("/logout")
def logout(
    request: Request,
    response: Response,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    cfg = get_settings()
    session_id = getattr(request.state, "admin_session_id", None)
    if session_id:
        db.execute(
            update(AdminSession)
            .where(AdminSession.id == session_id)
            .values(revoked_at=datetime.now(timezone.utc))
        )
    log_activity(
        db,
        admin=admin,
        action="LOGOUT",
        entity_type="admin_user",
        entity_id=admin.id,
        entity_name=admin.email,
        ip_address=get_client_ip(request),
    )
    db.commit()
    response.delete_cookie(key=cfg.SESSION_COOKIE_NAME, path="/")
    return {"message": "Logged out securely"}


@router.get("/me", response_model=AdminUserOut)
def get_me(admin: AdminUser = Depends(get_current_admin)):
    return admin


@router.put("/profile", response_model=AdminUserOut)
def update_profile(
    payload: AdminProfileUpdate,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    new_email = payload.email.strip().lower()
    if new_email != admin.email:
        conflict = db.scalar(select(AdminUser).where(AdminUser.email == new_email, AdminUser.id != admin.id))
        if conflict:
            raise HTTPException(status_code=400, detail="Email is already in use")
    admin.name = payload.name.strip()
    admin.email = new_email
    admin.role = payload.role.strip() or "Owner & Administrator"
    admin.bio = payload.bio.strip()
    log_activity(
        db,
        admin=admin,
        action="PROFILE_UPDATED",
        entity_type="admin_user",
        entity_id=admin.id,
        entity_name=admin.email,
        ip_address=get_client_ip(request),
    )
    db.commit()
    db.refresh(admin)
    return admin


@router.put("/password")
def change_password(
    payload: ChangePasswordRequest,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, admin.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if payload.current_password == payload.new_password:
        raise HTTPException(status_code=400, detail="New password must differ from current password")

    admin.password_hash = hash_password(payload.new_password)
    current_sid = getattr(request.state, "admin_session_id", None)
    db.execute(
        update(AdminSession)
        .where(
            AdminSession.admin_id == admin.id,
            AdminSession.id != current_sid,
            AdminSession.revoked_at.is_(None),
        )
        .values(revoked_at=datetime.now(timezone.utc))
    )
    log_activity(
        db,
        admin=admin,
        action="PASSWORD_CHANGED",
        entity_type="admin_user",
        entity_id=admin.id,
        entity_name=admin.email,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"message": "Password updated successfully"}


@router.post("/forgot-password")
def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    cfg = get_settings()
    ip = get_client_ip(request)
    allowed, retry_after = recovery_rate_limiter.check_and_record(f"forgot:{ip}", 5, 600)
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail=f"Too many recovery requests. Try again in {retry_after} seconds.",
        )

    email = payload.email.strip().lower()
    admin = db.scalar(select(AdminUser).where(AdminUser.email == email, AdminUser.is_active.is_(True)))
    if admin:
        raw_token = generate_token(32)
        reset_row = PasswordResetToken(
            admin_id=admin.id,
            token_hash=hash_token(raw_token),
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=20),
        )
        db.add(reset_row)
        log_activity(
            db,
            admin=admin,
            action="PASSWORD_RESET_REQUESTED",
            entity_type="admin_user",
            entity_id=admin.id,
            entity_name=admin.email,
            ip_address=ip,
        )
        db.commit()

        reset_link = f"{cfg.FRONTEND_URL.rstrip('/')}/admin/reset-password?token={raw_token}"
        if cfg.SMTP_HOST and cfg.SMTP_FROM:
            try:
                msg = EmailMessage()
                msg["Subject"] = f"{cfg.APP_NAME} — Admin Password Recovery"
                msg["From"] = cfg.SMTP_FROM
                msg["To"] = admin.email
                msg.set_content(
                    f"A password recovery request was initiated for your {cfg.APP_NAME} administrator account.\n\n"
                    f"Reset link (expires in 20 minutes):\n{reset_link}\n\n"
                    "If you did not request this, you can safely ignore this message."
                )
                with smtplib.SMTP(cfg.SMTP_HOST, cfg.SMTP_PORT, timeout=10) as server:
                    server.starttls()
                    if cfg.SMTP_USER and cfg.SMTP_PASSWORD:
                        server.login(cfg.SMTP_USER, cfg.SMTP_PASSWORD)
                    server.send_message(msg)
            except Exception as exc:
                logger.error("Failed to send password reset email: %s", exc)
        else:
            logger.warning("SMTP not configured. Password recovery link for %s: %s", admin.email, reset_link)

    return {
        "message": "If an administrator account matches that email, recovery instructions have been dispatched."
    }


@router.post("/reset-password")
def reset_password(
    payload: ResetPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    token_h = hash_token(payload.token)
    now = datetime.now(timezone.utc)
    token_row = db.scalar(
        select(PasswordResetToken).where(
            PasswordResetToken.token_hash == token_h,
            PasswordResetToken.used_at.is_(None),
        )
    )
    if not token_row:
        raise HTTPException(status_code=400, detail="Invalid or expired recovery token")

    exp = token_row.expires_at if token_row.expires_at.tzinfo else token_row.expires_at.replace(tzinfo=timezone.utc)
    if exp <= now:
        raise HTTPException(status_code=400, detail="Recovery token has expired")

    admin = db.get(AdminUser, token_row.admin_id)
    if not admin or not admin.is_active:
        raise HTTPException(status_code=400, detail="Administrator account unavailable")

    admin.password_hash = hash_password(payload.new_password)
    admin.failed_login_attempts = 0
    admin.locked_until = None
    token_row.used_at = now

    db.execute(
        update(AdminSession)
        .where(AdminSession.admin_id == admin.id, AdminSession.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    log_activity(
        db,
        admin=admin,
        action="PASSWORD_RESET_COMPLETED",
        entity_type="admin_user",
        entity_id=admin.id,
        entity_name=admin.email,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"message": "Password reset successfully. You can now sign in."}

