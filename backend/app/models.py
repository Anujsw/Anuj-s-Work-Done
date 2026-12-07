from datetime import date, datetime, timezone
from typing import Optional

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class AdminUser(Base):
    __tablename__ = "admin_users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(80), default="Owner & Administrator", nullable=False)
    bio: Mapped[str] = mapped_column(Text, default="", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    failed_login_attempts: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    locked_until: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    last_login_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    sessions: Mapped[list["AdminSession"]] = relationship(
        back_populates="admin", cascade="all, delete-orphan"
    )
    reset_tokens: Mapped[list["PasswordResetToken"]] = relationship(
        back_populates="admin", cascade="all, delete-orphan"
    )


class AdminSession(Base):
    __tablename__ = "admin_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    admin_id: Mapped[int] = mapped_column(ForeignKey("admin_users.id", ondelete="CASCADE"), nullable=False)
    token_hash: Mapped[str] = mapped_column(String(128), unique=True, index=True, nullable=False)
    remember_me: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    ip_address: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    user_agent: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    revoked_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    admin: Mapped["AdminUser"] = relationship(back_populates="sessions")


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    admin_id: Mapped[int] = mapped_column(ForeignKey("admin_users.id", ondelete="CASCADE"), nullable=False)
    token_hash: Mapped[str] = mapped_column(String(128), unique=True, index=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    used_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    admin: Mapped["AdminUser"] = relationship(back_populates="reset_tokens")


class Category(Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    icon: Mapped[str] = mapped_column(String(64), default="Folder", nullable=False)
    accent_color: Mapped[str] = mapped_column(String(32), default="#2563EB", nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, index=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    projects: Mapped[list["Project"]] = relationship(back_populates="category")


class MediaAsset(Base):
    __tablename__ = "media_assets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    storage_key: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    url: Mapped[str] = mapped_column(String(512), nullable=False)
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(120), nullable=False)
    asset_type: Mapped[str] = mapped_column(String(32), default="image", index=True, nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    width: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    height: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    alt_text: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    project_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("projects.id", ondelete="SET NULL"), nullable=True, index=True
    )
    uploaded_by_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("admin_users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class Project(Base):
    __tablename__ = "projects"
    __table_args__ = (
        Index("ix_projects_public_listing", "is_published", "visibility", "status", "display_order"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    slug: Mapped[str] = mapped_column(String(180), unique=True, index=True, nullable=False)
    short_description: Mapped[str] = mapped_column(String(400), default="", nullable=False)
    full_description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    category_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("categories.id", ondelete="SET NULL"), nullable=True, index=True
    )

    live_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    github_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    demo_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    documentation_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)

    thumbnail_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    cover_image_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    video_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    source_zip_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    source_zip_name: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    source_zip_size: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    status: Mapped[str] = mapped_column(String(32), default="IN DEVELOPMENT", index=True, nullable=False)
    is_published: Mapped[bool] = mapped_column(Boolean, default=False, index=True, nullable=False)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, index=True, nullable=False)
    visibility: Mapped[str] = mapped_column(String(32), default="public", index=True, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, index=True, nullable=False)
    completion_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    features: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )
    published_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    category: Mapped[Optional["Category"]] = relationship(back_populates="projects")
    technologies: Mapped[list["ProjectTechnology"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="ProjectTechnology.display_order"
    )
    images: Mapped[list["ProjectImage"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="ProjectImage.display_order"
    )


class ProjectTechnology(Base):
    __tablename__ = "project_technologies"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    kind: Mapped[str] = mapped_column(String(32), default="stack", nullable=False)  # stack|framework|language|tool
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    project: Mapped["Project"] = relationship(back_populates="technologies")


class ProjectImage(Base):
    __tablename__ = "project_images"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True, nullable=False)
    media_asset_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("media_assets.id", ondelete="SET NULL"), nullable=True
    )
    image_url: Mapped[str] = mapped_column(String(512), nullable=False)
    caption: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    project: Mapped["Project"] = relationship(back_populates="images")


class WebsiteSettings(Base):
    __tablename__ = "website_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    website_name: Mapped[str] = mapped_column(String(120), default="ANUJ'S WORK", nullable=False)
    website_description: Mapped[str] = mapped_column(
        Text,
        default="A collection of websites, digital products, experiments, and technology solutions developed by Anuj Sanjay Wadnere.",
        nullable=False,
    )
    hero_headline: Mapped[str] = mapped_column(
        String(200), default="Everything I've Built. One Place.", nullable=False
    )
    hero_description: Mapped[str] = mapped_column(
        Text,
        default="A collection of websites, digital products, experiments, and technology solutions developed by Anuj Sanjay Wadnere.",
        nullable=False,
    )
    footer_tagline: Mapped[str] = mapped_column(
        String(200), default="Built with curiosity. Developed with purpose.", nullable=False
    )
    logo_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    favicon_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    profile_image_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    about_image_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)

    owner_name: Mapped[str] = mapped_column(String(120), default="Anuj Sanjay Wadnere", nullable=False)
    owner_title: Mapped[str] = mapped_column(
        String(160), default="Full-Stack Builder, AI/ML & IoT Engineer", nullable=False
    )
    owner_bio: Mapped[str] = mapped_column(
        Text,
        default="Designing and shipping production websites, software products, AI/ML systems, and connected IoT solutions from concept to deployment.",
        nullable=False,
    )
    email: Mapped[str] = mapped_column(String(255), default="anujwadnere2005@gmail.com", nullable=False)
    phone: Mapped[str] = mapped_column(String(64), default="+91 7499916937", nullable=False)
    linkedin_url: Mapped[str] = mapped_column(String(512), default="https://linkedin.com", nullable=False)
    github_url: Mapped[str] = mapped_column(String(512), default="https://github.com", nullable=False)
    location: Mapped[str] = mapped_column(String(120), default="India", nullable=False)
    availability_status: Mapped[str] = mapped_column(
        String(120), default="Building new products & open to collaborations", nullable=False
    )

    default_theme: Mapped[str] = mapped_column(String(16), default="system", nullable=False)
    accent_color: Mapped[str] = mapped_column(String(32), default="#2563EB", nullable=False)
    allow_theme_toggle: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    seo_title: Mapped[str] = mapped_column(
        String(160), default="ANUJ'S WORK — Digital Work Showcase by Anuj Sanjay Wadnere", nullable=False
    )
    seo_description: Mapped[str] = mapped_column(
        Text,
        default="Explore websites, applications, AI/ML projects, IoT automation, SaaS products, and experiments built by Anuj Sanjay Wadnere.",
        nullable=False,
    )
    og_image_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    admin_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("admin_users.id", ondelete="SET NULL"), nullable=True
    )
    admin_email: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    action: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    entity_type: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    entity_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    entity_name: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    details: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    ip_address: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True, nullable=False)

