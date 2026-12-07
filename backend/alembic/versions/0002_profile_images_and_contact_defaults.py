"""Add profile image fields to website settings

Revision ID: 0002_profile_images_and_contact_defaults
Revises: 0001_initial_schema
Create Date: 2026-12-07
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002_profile_images_and_contact_defaults"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[Sequence[str], None] = None
depends_on: Union[Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("website_settings", sa.Column("profile_image_url", sa.String(512), nullable=False, server_default=""))
    op.add_column("website_settings", sa.Column("about_image_url", sa.String(512), nullable=False, server_default=""))


def downgrade() -> None:
    op.drop_column("website_settings", "about_image_url")
    op.drop_column("website_settings", "profile_image_url")
