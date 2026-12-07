from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import AdminUser, Category, WebsiteSettings
from app.security import hash_password

DEFAULT_CATEGORIES = [
    {
        "name": "Websites",
        "slug": "websites",
        "description": "Production web experiences, editorial sites, and responsive marketing platforms.",
        "icon": "Globe",
        "accent_color": "#2563EB",
        "display_order": 1,
    },
    {
        "name": "Applications",
        "slug": "applications",
        "description": "Full-stack desktop, mobile, and rich interactive software applications.",
        "icon": "AppWindow",
        "accent_color": "#0EA5E9",
        "display_order": 2,
    },
    {
        "name": "AI & Machine Learning",
        "slug": "ai-machine-learning",
        "description": "Intelligent models, LLM workflows, computer vision, and applied ML systems.",
        "icon": "BrainCircuit",
        "accent_color": "#7C3AED",
        "display_order": 3,
    },
    {
        "name": "IoT & Automation",
        "slug": "iot-automation",
        "description": "Connected hardware, embedded telemetry, smart sensors, and workflow automation.",
        "icon": "Cpu",
        "accent_color": "#059669",
        "display_order": 4,
    },
    {
        "name": "SaaS Products",
        "slug": "saas-products",
        "description": "Cloud-native multi-tenant products built for reliability, scale, and clarity.",
        "icon": "Layers",
        "accent_color": "#EA580C",
        "display_order": 5,
    },
    {
        "name": "Experiments & Other Work",
        "slug": "experiments-other-work",
        "description": "R&D prototypes, developer tools, open-source utilities, and technical explorations.",
        "icon": "FlaskConical",
        "accent_color": "#D97706",
        "display_order": 6,
    },
]


def seed_defaults(db: Session) -> None:
    # Seed default categories if empty
    existing_cats = db.scalars(select(Category.id)).first()
    if existing_cats is None:
        for item in DEFAULT_CATEGORIES:
            db.add(Category(**item))

    # Seed singleton website settings
    settings_row = db.get(WebsiteSettings, 1)
    if settings_row is None:
        settings_row = WebsiteSettings(id=1)
        db.add(settings_row)
        db.flush()

    # Keep the owner's canonical public contact details in sync when unset/placeholder
    if not settings_row.email or settings_row.email == "contact@anujsanjaywadnere.dev":
        settings_row.email = "anujwadnere2005@gmail.com"
    if not settings_row.phone:
        settings_row.phone = "+91 7499916937"
    if not settings_row.owner_name:
        settings_row.owner_name = "Anuj Sanjay Wadnere"

    # Bootstrap initial administrator strictly from environment variables if provided
    cfg = get_settings()
    if cfg.ADMIN_EMAIL and cfg.ADMIN_PASSWORD:
        email = cfg.ADMIN_EMAIL.strip().lower()
        existing_admin = db.scalar(select(AdminUser).where(AdminUser.email == email))
        if existing_admin is None:
            db.add(
                AdminUser(
                    name=cfg.ADMIN_NAME.strip() or "Anuj Sanjay Wadnere",
                    email=email,
                    password_hash=hash_password(cfg.ADMIN_PASSWORD),
                    role="Owner & Administrator",
                    bio="Creator of ANUJ'S WORK.",
                )
            )

    db.commit()

