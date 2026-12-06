from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.deps import get_client_ip, get_current_admin, log_activity
from app.models import ActivityLog, AdminUser, Category, MediaAsset, Project, WebsiteSettings
from app.schemas import (
    ActivityLogOut,
    DashboardOverviewOut,
    ProjectOut,
    WebsiteSettingsOut,
    WebsiteSettingsUpdate,
)

router = APIRouter(prefix="/api/admin", tags=["admin-settings"])


@router.get("/dashboard", response_model=DashboardOverviewOut)
def get_dashboard_overview(
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    total_projects = db.scalar(select(func.count(Project.id))) or 0
    published_projects = db.scalar(select(func.count(Project.id)).where(Project.is_published.is_(True))) or 0
    live_websites = (
        db.scalar(select(func.count(Project.id)).where(Project.is_published.is_(True), Project.status == "LIVE"))
        or 0
    )
    draft_projects = db.scalar(select(func.count(Project.id)).where(Project.is_published.is_(False))) or 0
    archived_projects = db.scalar(select(func.count(Project.id)).where(Project.status == "ARCHIVED")) or 0
    featured_projects = db.scalar(select(func.count(Project.id)).where(Project.is_featured.is_(True))) or 0
    media_assets_count = db.scalar(select(func.count(MediaAsset.id))) or 0

    cats = db.scalars(select(Category).order_by(Category.display_order.asc())).all()
    counts = dict(
        db.execute(select(Project.category_id, func.count(Project.id)).group_by(Project.category_id)).all()
    )
    categories_breakdown = [
        {"id": c.id, "name": c.name, "slug": c.slug, "accent_color": c.accent_color, "count": counts.get(c.id, 0)}
        for c in cats
    ]

    recently_added = db.scalars(
        select(Project)
        .options(selectinload(Project.category), selectinload(Project.technologies), selectinload(Project.images))
        .order_by(Project.created_at.desc())
        .limit(5)
    ).all()
    recently_updated = db.scalars(
        select(Project)
        .options(selectinload(Project.category), selectinload(Project.technologies), selectinload(Project.images))
        .order_by(Project.updated_at.desc())
        .limit(5)
    ).all()
    recent_activity = db.scalars(
        select(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(15)
    ).all()

    return DashboardOverviewOut(
        total_projects=total_projects,
        published_projects=published_projects,
        live_websites=live_websites,
        draft_projects=draft_projects,
        archived_projects=archived_projects,
        featured_projects=featured_projects,
        media_assets_count=media_assets_count,
        categories_breakdown=categories_breakdown,
        recently_added=[ProjectOut.model_validate(p) for p in recently_added],
        recently_updated=[ProjectOut.model_validate(p) for p in recently_updated],
        recent_activity=[ActivityLogOut.model_validate(a) for a in recent_activity],
    )


@router.get("/settings", response_model=WebsiteSettingsOut)
def get_admin_settings(
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    row = db.get(WebsiteSettings, 1)
    if not row:
        row = WebsiteSettings(id=1)
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


@router.put("/settings", response_model=WebsiteSettingsOut)
def update_admin_settings(
    payload: WebsiteSettingsUpdate,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    row = db.get(WebsiteSettings, 1)
    if not row:
        row = WebsiteSettings(id=1)
        db.add(row)
        db.flush()

    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        if isinstance(v, str):
            v = v.strip()
        setattr(row, k, v)

    log_activity(
        db,
        admin=admin,
        action="SETTINGS_UPDATED",
        entity_type="website_settings",
        entity_id=1,
        entity_name="Website Settings",
        details={"updated_fields": sorted(data.keys())},
        ip_address=get_client_ip(request),
    )
    db.commit()
    db.refresh(row)
    return row


@router.get("/activity", response_model=list[ActivityLogOut])
def get_activity_logs(
    limit: int = Query(default=50, ge=1, le=200),
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return db.scalars(select(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(limit)).all()

