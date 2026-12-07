import re
from datetime import date, datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


ProjectStatus = Literal["LIVE", "COMPLETED", "IN DEVELOPMENT", "COMING SOON", "ARCHIVED"]
ProjectVisibility = Literal["public", "unlisted", "private"]
TechKind = Literal["stack", "framework", "language", "tool"]
ThemeMode = Literal["light", "dark", "system"]

SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def slugify(value: str) -> str:
    s = value.strip().lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    s = re.sub(r"-{2,}", "-", s).strip("-")
    return s or "item"


def validate_safe_url(value: Optional[str], allow_relative: bool = False) -> str:
    if value is None:
        return ""
    v = value.strip()
    if not v:
        return ""
    if allow_relative and v.startswith("/"):
        return v
    if v.startswith("https://") or v.startswith("http://"):
        return v
    raise ValueError("URL must start with http:// or https://")


# ---------- Auth & Admin Profile ----------

class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=256)
    remember_me: bool = False


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=16, max_length=256)
    new_password: str = Field(min_length=8, max_length=256)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=256)
    new_password: str = Field(min_length=8, max_length=256)


class AdminProfileUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    role: str = Field(default="Owner & Administrator", max_length=80)
    bio: str = Field(default="", max_length=2000)


class AdminUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    role: str
    bio: str
    last_login_at: Optional[datetime] = None
    created_at: datetime


# ---------- Categories ----------

class CategoryBase(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    slug: Optional[str] = Field(default=None, max_length=120)
    description: str = Field(default="", max_length=500)
    icon: str = Field(default="Folder", max_length=64)
    accent_color: str = Field(default="#2563EB", max_length=32)
    display_order: int = 0

    @field_validator("slug")
    @classmethod
    def check_slug(cls, v: Optional[str]) -> Optional[str]:
        if v is None or not v.strip():
            return None
        cleaned = slugify(v)
        if not SLUG_RE.match(cleaned):
            raise ValueError("Invalid slug format")
        return cleaned


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    slug: Optional[str] = Field(default=None, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default=None, max_length=64)
    accent_color: Optional[str] = Field(default=None, max_length=32)
    display_order: Optional[int] = None


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    description: str
    icon: str
    accent_color: str
    display_order: int
    project_count: int = 0
    created_at: datetime
    updated_at: datetime


# ---------- Media Assets ----------

class MediaAssetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    storage_key: str
    url: str
    filename: str
    original_filename: str
    mime_type: str
    asset_type: str
    size_bytes: int
    width: Optional[int] = None
    height: Optional[int] = None
    alt_text: str
    project_id: Optional[int] = None
    created_at: datetime


class MediaAssetUpdate(BaseModel):
    alt_text: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[int] = None


# ---------- Projects ----------

class TechnologyItemIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    kind: TechKind = "stack"
    display_order: int = 0


class TechnologyItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    kind: str
    display_order: int


class ProjectImageIn(BaseModel):
    media_asset_id: Optional[int] = None
    image_url: str = Field(min_length=1, max_length=512)
    caption: str = Field(default="", max_length=255)
    display_order: int = 0

    @field_validator("image_url")
    @classmethod
    def check_image_url(cls, v: str) -> str:
        return validate_safe_url(v, allow_relative=True)


class ProjectImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    media_asset_id: Optional[int] = None
    image_url: str
    caption: str
    display_order: int


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    slug: Optional[str] = Field(default=None, max_length=180)
    short_description: str = Field(default="", max_length=400)
    full_description: str = Field(default="", max_length=50000)
    category_id: Optional[int] = None

    live_url: str = ""
    github_url: str = ""
    demo_url: str = ""
    documentation_url: str = ""

    thumbnail_url: str = ""
    cover_image_url: str = ""
    video_url: str = ""
    source_zip_url: str = ""
    source_zip_name: str = ""
    source_zip_size: int = 0

    status: ProjectStatus = "IN DEVELOPMENT"
    is_published: bool = False
    is_featured: bool = False
    visibility: ProjectVisibility = "public"
    display_order: int = 0
    completion_date: Optional[date] = None
    features: list[str] = Field(default_factory=list)

    technologies: list[TechnologyItemIn] = Field(default_factory=list)
    images: list[ProjectImageIn] = Field(default_factory=list)

    @field_validator("live_url", "github_url", "demo_url", "documentation_url")
    @classmethod
    def check_external_urls(cls, v: str) -> str:
        return validate_safe_url(v, allow_relative=False)

    @field_validator("thumbnail_url", "cover_image_url", "video_url", "source_zip_url")
    @classmethod
    def check_media_urls(cls, v: str) -> str:
        return validate_safe_url(v, allow_relative=True)


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=160)
    slug: Optional[str] = Field(default=None, max_length=180)
    short_description: Optional[str] = Field(default=None, max_length=400)
    full_description: Optional[str] = Field(default=None, max_length=50000)
    category_id: Optional[int] = None

    live_url: Optional[str] = None
    github_url: Optional[str] = None
    demo_url: Optional[str] = None
    documentation_url: Optional[str] = None

    thumbnail_url: Optional[str] = None
    cover_image_url: Optional[str] = None
    video_url: Optional[str] = None
    source_zip_url: Optional[str] = None
    source_zip_name: Optional[str] = None
    source_zip_size: Optional[int] = None

    status: Optional[ProjectStatus] = None
    is_published: Optional[bool] = None
    is_featured: Optional[bool] = None
    visibility: Optional[ProjectVisibility] = None
    display_order: Optional[int] = None
    completion_date: Optional[date] = None
    features: Optional[list[str]] = None

    technologies: Optional[list[TechnologyItemIn]] = None
    images: Optional[list[ProjectImageIn]] = None

    @field_validator("live_url", "github_url", "demo_url", "documentation_url")
    @classmethod
    def check_external_urls(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return validate_safe_url(v, allow_relative=False)

    @field_validator("thumbnail_url", "cover_image_url", "video_url", "source_zip_url")
    @classmethod
    def check_media_urls(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return validate_safe_url(v, allow_relative=True)


class ProjectCategoryBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    icon: str
    accent_color: str


class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    short_description: str
    full_description: str
    category_id: Optional[int] = None
    category: Optional[ProjectCategoryBrief] = None

    live_url: str
    github_url: str
    demo_url: str
    documentation_url: str

    thumbnail_url: str
    cover_image_url: str
    video_url: str
    source_zip_url: str
    source_zip_name: str
    source_zip_size: int

    status: str
    is_published: bool
    is_featured: bool
    visibility: str
    display_order: int
    completion_date: Optional[date] = None
    features: list[str]

    technologies: list[TechnologyItemOut] = []
    images: list[ProjectImageOut] = []

    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime] = None


class BulkProjectAction(BaseModel):
    project_ids: list[int] = Field(min_length=1)
    action: Literal["publish", "unpublish", "archive", "feature", "unfeature", "delete"]


class ReorderProjectsRequest(BaseModel):
    items: list[dict[str, int]]  # [{"id": 1, "display_order": 0}, ...]


# ---------- Settings & Stats ----------

class WebsiteSettingsOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    website_name: str
    website_description: str
    hero_headline: str
    hero_description: str
    footer_tagline: str
    logo_url: str
    favicon_url: str
    profile_image_url: str
    about_image_url: str
    owner_name: str
    owner_title: str
    owner_bio: str
    email: str
    phone: str
    linkedin_url: str
    github_url: str
    location: str
    availability_status: str
    default_theme: str
    accent_color: str
    allow_theme_toggle: bool
    seo_title: str
    seo_description: str
    og_image_url: str
    updated_at: datetime


class WebsiteSettingsUpdate(BaseModel):
    website_name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    website_description: Optional[str] = Field(default=None, max_length=2000)
    hero_headline: Optional[str] = Field(default=None, min_length=1, max_length=200)
    hero_description: Optional[str] = Field(default=None, max_length=2000)
    footer_tagline: Optional[str] = Field(default=None, max_length=200)
    logo_url: Optional[str] = Field(default=None, max_length=512)
    favicon_url: Optional[str] = Field(default=None, max_length=512)
    profile_image_url: Optional[str] = Field(default=None, max_length=512)
    about_image_url: Optional[str] = Field(default=None, max_length=512)
    owner_name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    owner_title: Optional[str] = Field(default=None, max_length=160)
    owner_bio: Optional[str] = Field(default=None, max_length=4000)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, max_length=64)
    linkedin_url: Optional[str] = Field(default=None, max_length=512)
    github_url: Optional[str] = Field(default=None, max_length=512)
    location: Optional[str] = Field(default=None, max_length=120)
    availability_status: Optional[str] = Field(default=None, max_length=120)
    default_theme: Optional[ThemeMode] = None
    accent_color: Optional[str] = Field(default=None, max_length=32)
    allow_theme_toggle: Optional[bool] = None
    seo_title: Optional[str] = Field(default=None, max_length=160)
    seo_description: Optional[str] = Field(default=None, max_length=500)
    og_image_url: Optional[str] = Field(default=None, max_length=512)

    @field_validator("linkedin_url", "github_url")
    @classmethod
    def check_social_urls(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return validate_safe_url(v, allow_relative=False)

    @field_validator("logo_url", "favicon_url", "og_image_url", "profile_image_url", "about_image_url")
    @classmethod
    def check_asset_urls(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return validate_safe_url(v, allow_relative=True)


class WorkStatisticsOut(BaseModel):
    total_projects: int
    live_websites: int
    completed_projects: int
    technologies_used: int
    in_development_projects: int


class ActivityLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    admin_email: str
    action: str
    entity_type: str
    entity_id: Optional[int] = None
    entity_name: str
    details: dict
    ip_address: str
    created_at: datetime


class DashboardOverviewOut(BaseModel):
    total_projects: int
    published_projects: int
    live_websites: int
    draft_projects: int
    archived_projects: int
    featured_projects: int
    media_assets_count: int
    categories_breakdown: list[dict]
    recently_added: list[ProjectOut]
    recently_updated: list[ProjectOut]
    recent_activity: list[ActivityLogOut]

