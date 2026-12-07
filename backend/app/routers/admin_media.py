from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_client_ip, get_current_admin, log_activity
from app.models import AdminUser, MediaAsset, Project, ProjectImage, WebsiteSettings
from app.schemas import MediaAssetOut, MediaAssetUpdate
from app.storage import get_storage_backend, validate_and_store_upload

router = APIRouter(prefix="/api/admin/media", tags=["admin-media"])


@router.get("", response_model=list[MediaAssetOut])
def list_media_assets(
    search: Optional[str] = Query(default=None),
    asset_type: Optional[str] = Query(default=None),
    project_id: Optional[int] = Query(default=None),
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    stmt = select(MediaAsset).order_by(MediaAsset.created_at.desc())
    if asset_type:
        stmt = stmt.where(MediaAsset.asset_type == asset_type)
    if project_id is not None:
        stmt = stmt.where(MediaAsset.project_id == project_id)
    if search:
        q = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                MediaAsset.original_filename.ilike(q),
                MediaAsset.alt_text.ilike(q),
                MediaAsset.filename.ilike(q),
            )
        )
    return db.scalars(stmt).all()


@router.post("/upload", response_model=list[MediaAssetOut], status_code=status.HTTP_201_CREATED)
async def upload_media_assets(
    request: Request,
    files: list[UploadFile] = File(...),
    kind: str = Form(default="image"),
    project_id: Optional[int] = Form(default=None),
    alt_text: str = Form(default=""),
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")
    if project_id is not None and not db.get(Project, project_id):
        raise HTTPException(status_code=400, detail="Referenced project does not exist")

    created: list[MediaAsset] = []
    for f in files:
        stored = await validate_and_store_upload(f, kind=kind)
        asset = MediaAsset(
            storage_key=stored.storage_key,
            url=stored.url,
            filename=stored.filename,
            original_filename=stored.original_filename,
            mime_type=stored.mime_type,
            asset_type=stored.asset_type,
            size_bytes=stored.size_bytes,
            width=stored.width,
            height=stored.height,
            alt_text=alt_text.strip(),
            project_id=project_id,
            uploaded_by_id=admin.id,
        )
        db.add(asset)
        created.append(asset)

    db.flush()
    log_activity(
        db,
        admin=admin,
        action="MEDIA_UPLOADED",
        entity_type="media_asset",
        entity_name=", ".join(a.original_filename for a in created[:3]),
        details={"count": len(created), "kind": kind},
        ip_address=get_client_ip(request),
    )
    db.commit()
    for a in created:
        db.refresh(a)
    return created


@router.patch("/{asset_id}", response_model=MediaAssetOut)
def update_media_asset(
    asset_id: int,
    payload: MediaAssetUpdate,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    asset = db.get(MediaAsset, asset_id)
    if not asset:
        raise HTTPException(status_code=404, detail="Media asset not found")
    data = payload.model_dump(exclude_unset=True)
    if "alt_text" in data and data["alt_text"] is not None:
        asset.alt_text = data["alt_text"].strip()
    if "project_id" in data:
        if data["project_id"] is not None and not db.get(Project, data["project_id"]):
            raise HTTPException(status_code=400, detail="Project not found")
        asset.project_id = data["project_id"]
    db.commit()
    db.refresh(asset)
    return asset


@router.delete("/{asset_id}")
def delete_media_asset(
    asset_id: int,
    request: Request,
    force: bool = Query(default=False),
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    asset = db.get(MediaAsset, asset_id)
    if not asset:
        raise HTTPException(status_code=404, detail="Media asset not found")

    if not force:
        in_projects = db.scalar(
            select(Project.id).where(
                or_(
                    Project.thumbnail_url == asset.url,
                    Project.cover_image_url == asset.url,
                    Project.video_url == asset.url,
                    Project.source_zip_url == asset.url,
                )
            )
        )
        in_gallery = db.scalar(select(ProjectImage.id).where(ProjectImage.image_url == asset.url))
        settings_row = db.get(WebsiteSettings, 1)
        in_settings = bool(
            settings_row
            and asset.url in {
                settings_row.logo_url,
                settings_row.favicon_url,
                settings_row.og_image_url,
                settings_row.profile_image_url,
                settings_row.about_image_url,
            }
        )
        if in_projects or in_gallery or in_settings:
            raise HTTPException(
                status_code=409,
                detail="Media asset is currently referenced by a project or site setting. Pass force=true to delete anyway.",
            )

    backend = get_storage_backend()
    try:
        backend.delete_key(asset.storage_key)
    except Exception:
        pass

    name = asset.original_filename
    db.delete(asset)
    log_activity(
        db,
        admin=admin,
        action="MEDIA_DELETED",
        entity_type="media_asset",
        entity_id=asset_id,
        entity_name=name,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"message": f"Deleted media asset '{name}'"}

