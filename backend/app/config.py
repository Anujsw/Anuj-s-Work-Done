from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT_DIR = Path(__file__).resolve().parents[2]
BACKEND_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(str(ROOT_DIR / ".env"), str(BACKEND_DIR / ".env")),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "ANUJ'S WORK"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False
    FRONTEND_URL: str = "http://localhost:5173"

    SECRET_KEY: str = "dev-only-insecure-key-override-in-env"
    SESSION_COOKIE_NAME: str = "anujs_work_session"
    COOKIE_SECURE: bool = False

    DATABASE_URL: str = f"sqlite:///{(ROOT_DIR / 'data' / 'anujs_work.db').as_posix()}"

    STORAGE_BACKEND: str = "local"
    LOCAL_STORAGE_DIR: str = str(ROOT_DIR / "data" / "media")
    PUBLIC_MEDIA_BASE_URL: str = "/media"

    S3_ENDPOINT_URL: str = ""
    S3_BUCKET: str = ""
    S3_REGION: str = "us-east-1"
    S3_ACCESS_KEY_ID: str = ""
    S3_SECRET_ACCESS_KEY: str = ""
    S3_PUBLIC_BASE_URL: str = ""

    ADMIN_NAME: str = "Anuj Sanjay Wadnere"
    ADMIN_EMAIL: str = ""
    ADMIN_PASSWORD: str = ""

    MAX_IMAGE_UPLOAD_BYTES: int = 10 * 1024 * 1024  # 10 MB
    MAX_VIDEO_UPLOAD_BYTES: int = 100 * 1024 * 1024  # 100 MB
    MAX_ZIP_UPLOAD_BYTES: int = 50 * 1024 * 1024  # 50 MB

    LOGIN_RATE_LIMIT_MAX_ATTEMPTS: int = 10
    LOGIN_RATE_LIMIT_WINDOW_SECONDS: int = 300
    SESSION_TTL_HOURS: int = 24
    REMEMBER_SESSION_TTL_DAYS: int = 30

    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = ""

    def model_post_init(self, __context) -> None:
        storage_path = Path(self.LOCAL_STORAGE_DIR)
        if not storage_path.is_absolute():
            self.LOCAL_STORAGE_DIR = str((ROOT_DIR / storage_path).resolve())


@lru_cache
def get_settings() -> Settings:
    return Settings()

