from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.deps import get_client_ip, get_current_admin, log_activity
from app.models import AdminUser, Category, Project, ProjectImage, ProjectTechnology
from app.schemas import (
    BulkProjectAction,
    ProjectCreate,
    ProjectOut,
    ProjectUpdate,
    ReorderProjectsRequest,
    slugify,
)

router = APIRouter(prefix="/api/admin/projects", tags=["admin-projects"])


def _ensure_unique_slug(db: Session, desired_slug: str, exclude_project_id: Optional[int] = None) -> str:
    base = slugify(desired_slug)
    candidate = base
    suffix = 2
    while True:
        stmt = select(Project.id).where(Project.slug == candidate)
        if exclude_project_id is not None:
            stmt = stmt.where(Project.id != exclude_project_id)
        if db.scalar(stmt) is None:
            return candidate
        candidate = f"{base}-{suffix}"
        suffix += 1


def _load_project_or_404(db: Session, project_id: int) -> Project:
    project = db.scalar(
        select(Project)
        .options(
            selectinload(Project.category),
            selectinload(Project.technologies),
            selectinload(Project.images),
        )
        .where(Project.id == project_id)
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("", response_model=list[ProjectOut])
def list_admin_projects(
    search: Optional[str] = Query(default=None),
    category_id: Optional[int] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    publication: Optional[str] = Query(default=None),  # all | draft | published
    featured: Optional[bool] = Query(default=None),
    sort: str = Query(default="updated"),  # updated | newest | order | name
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    stmt = select(Project).options(
        selectinload(Project.category),
        selectinload(Project.technologies),
        selectinload(Project.images),
    )

    if category_id is not None:
        stmt = stmt.where(Project.category_id == category_id)
    if status_filter:
        stmt = stmt.where(Project.status == status_filter.upper())
    if publication == "draft":
        stmt = stmt.where(Project.is_published.is_(False))
    elif publication == "published":
        stmt = stmt.where(Project.is_published.is_(True))
    if featured is not None:
        stmt = stmt.where(Project.is_featured.is_(featured))
    if search:
        q = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Project.name.ilike(q),
                Project.slug.ilike(q),
                Project.short_description.ilike(q),
                Project.technologies.any(ProjectTechnology.name.ilike(q)),
            )
        )

    if sort == "order":
        stmt = stmt.order_by(Project.display_order.asc(), Project.updated_at.desc())
    elif sort == "newest":
        stmt = stmt.order_by(Project.created_at.desc())
    elif sort == "name":
        stmt = stmt.order_by(Project.name.asc())
    else:
        stmt = stmt.order_by(Project.updated_at.desc())

    return db.scalars(stmt).all()


@router.get("/technologies/suggestions", response_model=list[str])
def get_technology_suggestions(
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    rows = db.scalars(
        select(ProjectTechnology.name).distinct().order_by(ProjectTechnology.name.asc())
    ).all()
    return list(rows)


@router.get("/{project_id}", response_model=ProjectOut)
def get_admin_project(
    project_id: int,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return _load_project_or_404(db, project_id)


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    if payload.category_id is not None and not db.get(Category, payload.category_id):
        raise HTTPException(status_code=400, detail="Selected category does not exist")

    slug = _ensure_unique_slug(db, payload.slug or payload.name)
    now = datetime.now(timezone.utc)

    project = Project(
        name=payload.name.strip(),
        slug=slug,
        short_description=payload.short_description.strip(),
        full_description=payload.full_description.strip(),
        category_id=payload.category_id,
        live_url=payload.live_url,
        github_url=payload.github_url,
        demo_url=payload.demo_url,
        documentation_url=payload.documentation_url,
        thumbnail_url=payload.thumbnail_url,
        cover_image_url=payload.cover_image_url or payload.thumbnail_url,
        video_url=payload.video_url,
        source_zip_url=payload.source_zip_url,
        source_zip_name=payload.source_zip_name,
        source_zip_size=payload.source_zip_size,
        status=payload.status,
        is_published=payload.is_published,
        is_featured=payload.is_featured,
        visibility=payload.visibility,
        display_order=payload.display_order,
        completion_date=payload.completion_date,
        features=[f.strip() for f in payload.features if f and f.strip()],
        published_at=now if payload.is_published else None,
    )
    db.add(project)
    db.flush()

    for idx, tech in enumerate(payload.technologies):
        name = tech.name.strip()
        if name:
            db.add(
                ProjectTechnology(
                    project_id=project.id,
                    name=name,
                    kind=tech.kind,
                    display_order=tech.display_order or idx,
                )
            )

    for idx, img in enumerate(payload.images):
        db.add(
            ProjectImage(
                project_id=project.id,
                media_asset_id=img.media_asset_id,
                image_url=img.image_url,
                caption=img.caption.strip(),
                display_order=img.display_order or idx,
            )
        )

    log_activity(
        db,
        admin=admin,
        action="PROJECT_PUBLISHED" if payload.is_published else "PROJECT_CREATED_DRAFT",
        entity_type="project",
        entity_id=project.id,
        entity_name=project.name,
        details={"slug": project.slug, "status": project.status},
        ip_address=get_client_ip(request),
    )
    db.commit()
    return _load_project_or_404(db, project.id)


@router.put("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    project = _load_project_or_404(db, project_id)
    data = payload.model_dump(exclude_unset=True)

    if "category_id" in data and data["category_id"] is not None:
        if not db.get(Category, data["category_id"]):
            raise HTTPException(status_code=400, detail="Selected category does not exist")

    if "slug" in data and data["slug"]:
        project.slug = _ensure_unique_slug(db, data["slug"], exclude_project_id=project.id)
    elif "name" in data and data["name"] and not project.slug:
        project.slug = _ensure_unique_slug(db, data["name"], exclude_project_id=project.id)

    simple_fields = [
        "name",
        "short_description",
        "full_description",
        "category_id",
        "live_url",
        "github_url",
        "demo_url",
        "documentation_url",
        "thumbnail_url",
        "cover_image_url",
        "video_url",
        "source_zip_url",
        "source_zip_name",
        "source_zip_size",
        "status",
        "is_featured",
        "visibility",
        "display_order",
        "completion_date",
    ]
    for field in simple_fields:
        if field in data:
            val = data[field]
            if isinstance(val, str):
                val = val.strip()
            setattr(project, field, val)

    if "features" in data and data["features"] is not None:
        project.features = [f.strip() for f in data["features"] if f and f.strip()]

    if "is_published" in data and data["is_published"] is not None:
        was_published = project.is_published
        project.is_published = data["is_published"]
        if project.is_published and not was_published and project.published_at is None:
            project.published_at = datetime.now(timezone.utc)

    if payload.technologies is not None:
        project.technologies.clear()
        db.flush()
        for idx, tech in enumerate(payload.technologies):
            name = tech.name.strip()
            if name:
                project.technologies.append(
                    ProjectTechnology(
                        name=name,
                        kind=tech.kind,
                        display_order=tech.display_order or idx,
                    )
                )

    if payload.images is not None:
        project.images.clear()
        db.flush()
        for idx, img in enumerate(payload.images):
            project.images.append(
                ProjectImage(
                    media_asset_id=img.media_asset_id,
                    image_url=img.image_url,
                    caption=img.caption.strip(),
                    display_order=img.display_order or idx,
                )
            )

    log_activity(
        db,
        admin=admin,
        action="PROJECT_UPDATED",
        entity_type="project",
        entity_id=project.id,
        entity_name=project.name,
        details={"is_published": project.is_published, "status": project.status},
        ip_address=get_client_ip(request),
    )
    db.commit()
    return _load_project_or_404(db, project.id)


@router.post("/{project_id}/duplicate", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def duplicate_project(
    project_id: int,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    src = _load_project_or_404(db, project_id)
    new_slug = _ensure_unique_slug(db, f"{src.slug}-copy")
    clone = Project(
        name=f"{src.name} (Copy)",
        slug=new_slug,
        short_description=src.short_description,
        full_description=src.full_description,
        category_id=src.category_id,
        live_url=src.live_url,
        github_url=src.github_url,
        demo_url=src.demo_url,
        documentation_url=src.documentation_url,
        thumbnail_url=src.thumbnail_url,
        cover_image_url=src.cover_image_url,
        video_url=src.video_url,
        source_zip_url=src.source_zip_url,
        source_zip_name=src.source_zip_name,
        source_zip_size=src.source_zip_size,
        status=src.status,
        is_published=False,
        is_featured=False,
        visibility=src.visibility,
        display_order=src.display_order + 1,
        completion_date=src.completion_date,
        features=list(src.features or []),
    )
    db.add(clone)
    db.flush()

    for t in src.technologies:
        db.add(ProjectTechnology(project_id=clone.id, name=t.name, kind=t.kind, display_order=t.display_order))
    for i in src.images:
        db.add(
            ProjectImage(
                project_id=clone.id,
                media_asset_id=i.media_asset_id,
                image_url=i.image_url,
                caption=i.caption,
                display_order=i.display_order,
            )
        )

    log_activity(
        db,
        admin=admin,
        action="PROJECT_DUPLICATED",
        entity_type="project",
        entity_id=clone.id,
        entity_name=clone.name,
        details={"source_id": src.id},
        ip_address=get_client_ip(request),
    )
    db.commit()
    return _load_project_or_404(db, clone.id)


@router.post("/{project_id}/publish", response_model=ProjectOut)
def publish_project(
    project_id: int,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    project = _load_project_or_404(db, project_id)
    project.is_published = True
    if project.status == "ARCHIVED":
        project.status = "COMPLETED"
    if project.published_at is None:
        project.published_at = datetime.now(timezone.utc)
    log_activity(
        db,
        admin=admin,
        action="PROJECT_PUBLISHED",
        entity_type="project",
        entity_id=project.id,
        entity_name=project.name,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return _load_project_or_404(db, project.id)


@router.post("/{project_id}/unpublish", response_model=ProjectOut)
def unpublish_project(
    project_id: int,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    project = _load_project_or_404(db, project_id)
    project.is_published = False
    log_activity(
        db,
        admin=admin,
        action="PROJECT_UNPUBLISHED",
        entity_type="project",
        entity_id=project.id,
        entity_name=project.name,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return _load_project_or_404(db, project.id)


@router.post("/{project_id}/archive", response_model=ProjectOut)
def archive_project(
    project_id: int,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    project = _load_project_or_404(db, project_id)
    project.status = "ARCHIVED"
    project.is_featured = False
    log_activity(
        db,
        admin=admin,
        action="PROJECT_ARCHIVED",
        entity_type="project",
        entity_id=project.id,
        entity_name=project.name,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return _load_project_or_404(db, project.id)


@router.post("/{project_id}/toggle-feature", response_model=ProjectOut)
def toggle_feature_project(
    project_id: int,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    project = _load_project_or_404(db, project_id)
    project.is_featured = not project.is_featured
    log_activity(
        db,
        admin=admin,
        action="PROJECT_FEATURE_TOGGLED",
        entity_type="project",
        entity_id=project.id,
        entity_name=project.name,
        details={"is_featured": project.is_featured},
        ip_address=get_client_ip(request),
    )
    db.commit()
    return _load_project_or_404(db, project.id)


@router.post("/reorder")
def reorder_projects(
    payload: ReorderProjectsRequest,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    for item in payload.items:
        pid = item.get("id")
        order = item.get("display_order")
        if pid is not None and order is not None:
            proj = db.get(Project, pid)
            if proj:
                proj.display_order = order
    log_activity(
        db,
        admin=admin,
        action="PROJECTS_REORDERED",
        entity_type="project",
        entity_name=f"{len(payload.items)} projects",
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"message": "Display order updated"}


@router.post("/bulk")
def bulk_project_action(
    payload: BulkProjectAction,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    projects = db.scalars(select(Project).where(Project.id.in_(payload.project_ids))).all()
    if not projects:
        raise HTTPException(status_code=404, detail="No matching projects found")

    now = datetime.now(timezone.utc)
    for proj in projects:
        if payload.action == "publish":
            proj.is_published = True
            if proj.published_at is None:
                proj.published_at = now
        elif payload.action == "unpublish":
            proj.is_published = False
        elif payload.action == "archive":
            proj.status = "ARCHIVED"
            proj.is_featured = False
        elif payload.action == "feature":
            proj.is_featured = True
        elif payload.action == "unfeature":
            proj.is_featured = False
        elif payload.action == "delete":
            db.delete(proj)

    log_activity(
        db,
        admin=admin,
        action=f"PROJECTS_BULK_{payload.action.upper()}",
        entity_type="project",
        entity_name=f"{len(projects)} projects",
        details={"project_ids": payload.project_ids},
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"message": f"Bulk action '{payload.action}' applied to {len(projects)} projects"}


@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    name = project.name
    db.delete(project)
    log_activity(
        db,
        admin=admin,
        action="PROJECT_DELETED",
        entity_type="project",
        entity_id=project_id,
        entity_name=name,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"message": f"Deleted project '{name}'"}

