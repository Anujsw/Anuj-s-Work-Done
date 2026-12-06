from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import Category, Project, ProjectTechnology, WebsiteSettings
from app.schemas import CategoryOut, ProjectOut, WebsiteSettingsOut, WorkStatisticsOut

router = APIRouter(prefix="/api/public", tags=["public"])


def _public_project_query():
    return (
        select(Project)
        .options(
            selectinload(Project.category),
            selectinload(Project.technologies),
            selectinload(Project.images),
        )
        .where(
            Project.is_published.is_(True),
            Project.visibility == "public",
            Project.status != "ARCHIVED",
        )
    )


def _compute_stats(db: Session) -> WorkStatisticsOut:
    base_filter = [
        Project.is_published.is_(True),
        Project.visibility == "public",
        Project.status != "ARCHIVED",
    ]
    total = db.scalar(select(func.count(Project.id)).where(*base_filter)) or 0
    live = db.scalar(select(func.count(Project.id)).where(*base_filter, Project.status == "LIVE")) or 0
    completed = db.scalar(select(func.count(Project.id)).where(*base_filter, Project.status == "COMPLETED")) or 0
    in_dev = db.scalar(select(func.count(Project.id)).where(*base_filter, Project.status == "IN DEVELOPMENT")) or 0

    tech_count = (
        db.scalar(
            select(func.count(func.distinct(func.lower(ProjectTechnology.name))))
            .join(Project, Project.id == ProjectTechnology.project_id)
            .where(*base_filter)
        )
        or 0
    )

    return WorkStatisticsOut(
        total_projects=total,
        live_websites=live,
        completed_projects=completed,
        technologies_used=tech_count,
        in_development_projects=in_dev,
    )


def _get_categories_with_counts(db: Session) -> list[CategoryOut]:
    cats = db.scalars(select(Category).order_by(Category.display_order.asc(), Category.id.asc())).all()
    counts_rows = db.execute(
        select(Project.category_id, func.count(Project.id))
        .where(
            Project.is_published.is_(True),
            Project.visibility == "public",
            Project.status != "ARCHIVED",
        )
        .group_by(Project.category_id)
    ).all()
    count_map = {cid: cnt for cid, cnt in counts_rows if cid is not None}

    result: list[CategoryOut] = []
    for c in cats:
        out = CategoryOut.model_validate(c)
        out.project_count = count_map.get(c.id, 0)
        result.append(out)
    return result


@router.get("/bootstrap")
def get_public_bootstrap(db: Session = Depends(get_db)):
    settings_row = db.get(WebsiteSettings, 1)
    if settings_row is None:
        settings_row = WebsiteSettings(id=1)
        db.add(settings_row)
        db.commit()
        db.refresh(settings_row)

    categories = _get_categories_with_counts(db)
    stats = _compute_stats(db)

    featured = db.scalars(
        _public_project_query()
        .where(or_(Project.is_featured.is_(True), Project.status == "IN DEVELOPMENT"))
        .order_by(Project.is_featured.desc(), Project.display_order.asc(), Project.created_at.desc())
        .limit(6)
    ).all()

    projects = db.scalars(
        _public_project_query().order_by(Project.display_order.asc(), Project.created_at.desc())
    ).all()

    return {
        "settings": WebsiteSettingsOut.model_validate(settings_row),
        "categories": categories,
        "stats": stats,
        "currently_working_on": [ProjectOut.model_validate(p) for p in featured],
        "projects": [ProjectOut.model_validate(p) for p in projects],
    }


@router.get("/settings", response_model=WebsiteSettingsOut)
def get_public_settings(db: Session = Depends(get_db)):
    row = db.get(WebsiteSettings, 1)
    if not row:
        row = WebsiteSettings(id=1)
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


@router.get("/categories", response_model=list[CategoryOut])
def get_public_categories(db: Session = Depends(get_db)):
    return _get_categories_with_counts(db)


@router.get("/stats", response_model=WorkStatisticsOut)
def get_public_stats(db: Session = Depends(get_db)):
    return _compute_stats(db)


@router.get("/projects", response_model=list[ProjectOut])
def list_public_projects(
    category: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    technology: Optional[str] = Query(default=None),
    featured: Optional[bool] = Query(default=None),
    sort: str = Query(default="order"),
    db: Session = Depends(get_db),
):
    stmt = _public_project_query()

    if category:
        stmt = stmt.join(Category, Project.category_id == Category.id).where(Category.slug == category)
    if status:
        stmt = stmt.where(Project.status == status.upper())
    if featured is not None:
        stmt = stmt.where(Project.is_featured.is_(featured))
    if technology:
        stmt = stmt.where(
            Project.technologies.any(func.lower(ProjectTechnology.name) == technology.strip().lower())
        )
    if search:
        q = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Project.name.ilike(q),
                Project.short_description.ilike(q),
                Project.full_description.ilike(q),
                Project.technologies.any(ProjectTechnology.name.ilike(q)),
            )
        )

    if sort == "newest":
        stmt = stmt.order_by(Project.created_at.desc())
    elif sort == "name":
        stmt = stmt.order_by(Project.name.asc())
    else:
        stmt = stmt.order_by(Project.is_featured.desc(), Project.display_order.asc(), Project.created_at.desc())

    return db.scalars(stmt).all()


@router.get("/projects/{slug}")
def get_public_project_detail(slug: str, db: Session = Depends(get_db)):
    project = db.scalar(
        select(Project)
        .options(
            selectinload(Project.category),
            selectinload(Project.technologies),
            selectinload(Project.images),
        )
        .where(
            Project.slug == slug,
            Project.is_published.is_(True),
            Project.visibility.in_(["public", "unlisted"]),
        )
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    related_stmt = (
        _public_project_query()
        .where(Project.id != project.id)
    )
    if project.category_id:
        related = db.scalars(
            related_stmt.where(Project.category_id == project.category_id)
            .order_by(Project.is_featured.desc(), Project.display_order.asc())
            .limit(3)
        ).all()
    else:
        related = []

    if len(related) < 3:
        existing_ids = {project.id, *(r.id for r in related)}
        fallback = db.scalars(
            _public_project_query()
            .where(Project.id.notin_(existing_ids))
            .order_by(Project.is_featured.desc(), Project.created_at.desc())
            .limit(3 - len(related))
        ).all()
        related.extend(fallback)

    return {
        "project": ProjectOut.model_validate(project),
        "related_projects": [ProjectOut.model_validate(r) for r in related],
    }

