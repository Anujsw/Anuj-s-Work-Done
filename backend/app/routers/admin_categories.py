from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_client_ip, get_current_admin, log_activity
from app.models import AdminUser, Category, Project
from app.schemas import CategoryCreate, CategoryOut, CategoryUpdate, slugify

router = APIRouter(prefix="/api/admin/categories", tags=["admin-categories"])


@router.get("", response_model=list[CategoryOut])
def list_admin_categories(
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    cats = db.scalars(select(Category).order_by(Category.display_order.asc(), Category.id.asc())).all()
    counts = dict(
        db.execute(select(Project.category_id, func.count(Project.id)).group_by(Project.category_id)).all()
    )
    out = []
    for c in cats:
        item = CategoryOut.model_validate(c)
        item.project_count = counts.get(c.id, 0)
        out.append(item)
    return out


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    slug = slugify(payload.slug or payload.name)
    if db.scalar(select(Category).where((Category.slug == slug) | (Category.name == payload.name.strip()))):
        raise HTTPException(status_code=400, detail="Category name or slug already exists")

    cat = Category(
        name=payload.name.strip(),
        slug=slug,
        description=payload.description.strip(),
        icon=payload.icon.strip() or "Folder",
        accent_color=payload.accent_color.strip() or "#2563EB",
        display_order=payload.display_order,
    )
    db.add(cat)
    db.flush()
    log_activity(
        db,
        admin=admin,
        action="CATEGORY_CREATED",
        entity_type="category",
        entity_id=cat.id,
        entity_name=cat.name,
        ip_address=get_client_ip(request),
    )
    db.commit()
    db.refresh(cat)
    return CategoryOut.model_validate(cat)


@router.put("/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    payload: CategoryUpdate,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    cat = db.get(Category, category_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")

    data = payload.model_dump(exclude_unset=True)
    if "name" in data and data["name"]:
        cat.name = data["name"].strip()
    if "slug" in data and data["slug"]:
        new_slug = slugify(data["slug"])
        conflict = db.scalar(select(Category).where(Category.slug == new_slug, Category.id != category_id))
        if conflict:
            raise HTTPException(status_code=400, detail="Slug already exists")
        cat.slug = new_slug
    if "description" in data and data["description"] is not None:
        cat.description = data["description"].strip()
    if "icon" in data and data["icon"]:
        cat.icon = data["icon"].strip()
    if "accent_color" in data and data["accent_color"]:
        cat.accent_color = data["accent_color"].strip()
    if "display_order" in data and data["display_order"] is not None:
        cat.display_order = data["display_order"]

    log_activity(
        db,
        admin=admin,
        action="CATEGORY_UPDATED",
        entity_type="category",
        entity_id=cat.id,
        entity_name=cat.name,
        ip_address=get_client_ip(request),
    )
    db.commit()
    db.refresh(cat)
    cnt = db.scalar(select(func.count(Project.id)).where(Project.category_id == cat.id)) or 0
    out = CategoryOut.model_validate(cat)
    out.project_count = cnt
    return out


@router.delete("/{category_id}")
def delete_category(
    category_id: int,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    cat = db.get(Category, category_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    name = cat.name
    db.delete(cat)
    log_activity(
        db,
        admin=admin,
        action="CATEGORY_DELETED",
        entity_type="category",
        entity_id=category_id,
        entity_name=name,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"message": f"Deleted category '{name}'"}

