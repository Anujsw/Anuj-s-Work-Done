
import io
import uuid
import zipfile
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

import boto3
from fastapi import HTTPException, UploadFile, status
from PIL import Image, ImageOps

from app.config import get_settings


ALLOWED_IMAGE_MIMES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/x-icon": "ico",
    "image/vnd.microsoft.icon": "ico",
}

ALLOWED_VIDEO_MIMES = {
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/quicktime": "mov",
}

ALLOWED_ARCHIVE_MIMES = {
    "application/zip",
    "application/x-zip-compressed",
    "multipart/x-zip",
    "application/octet-stream",
}


@dataclass
class StoredFile:
    storage_key: str
    url: str
    filename: str
    original_filename: str
    mime_type: str
    asset_type: str
    size_bytes: int
    width: Optional[int] = None
    height: Optional[int] = None


class StorageBackend:
    def save_bytes(self, key: str, data: bytes, content_type: str) -> str:
        raise NotImplementedError

    def delete_key(self, key: str) -> None:
        raise NotImplementedError


class LocalStorageBackend(StorageBackend):
    def __init__(self, root_dir: str, public_base_url: str) -> None:
        self.root = Path(root_dir).resolve()
        self.root.mkdir(parents=True, exist_ok=True)
        self.public_base = public_base_url.rstrip("/")

    def save_bytes(self, key: str, data: bytes, content_type: str) -> str:
        target = (self.root / key).resolve()

        if not str(target).startswith(str(self.root)):
            raise HTTPException(
                status_code=400,
                detail="Invalid storage key",
            )

        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)

        normalized_key = key.replace("\\", "/")
        return f"{self.public_base}/{normalized_key}"

    def delete_key(self, key: str) -> None:
        target = (self.root / key).resolve()

        if str(target).startswith(str(self.root)) and target.is_file():
            target.unlink(missing_ok=True)


class S3StorageBackend(StorageBackend):
    def __init__(self) -> None:
        settings = get_settings()

        self.bucket = settings.S3_BUCKET
        self.public_base = settings.S3_PUBLIC_BASE_URL.rstrip("/")

        self.client = boto3.client(
            "s3",
            endpoint_url=settings.S3_ENDPOINT_URL or None,
            region_name=settings.S3_REGION or "us-east-1",
            aws_access_key_id=settings.S3_ACCESS_KEY_ID or None,
            aws_secret_access_key=settings.S3_SECRET_ACCESS_KEY or None,
        )

    def save_bytes(self, key: str, data: bytes, content_type: str) -> str:
        self.client.put_object(
            Bucket=self.bucket,
            Key=key,
            Body=data,
            ContentType=content_type,
            CacheControl="public, max-age=31536000, immutable",
        )

        if self.public_base:
            return f"{self.public_base}/{key}"

        settings = get_settings()

        if settings.S3_ENDPOINT_URL:
            return (
                f"{settings.S3_ENDPOINT_URL.rstrip('/')}"
                f"/{self.bucket}/{key}"
            )

        return (
            f"https://{self.bucket}.s3."
            f"{settings.S3_REGION}.amazonaws.com/{key}"
        )

    def delete_key(self, key: str) -> None:
        self.client.delete_object(
            Bucket=self.bucket,
            Key=key,
        )


def get_storage_backend() -> StorageBackend:
    settings = get_settings()

    if settings.STORAGE_BACKEND.lower() == "s3" and settings.S3_BUCKET:
        return S3StorageBackend()

    return LocalStorageBackend(
        settings.LOCAL_STORAGE_DIR,
        settings.PUBLIC_MEDIA_BASE_URL,
    )


def _optimize_image(
    raw_bytes: bytes,
    content_type: str,
) -> tuple[bytes, str, str, Optional[int], Optional[int]]:

    if content_type in {"image/x-icon", "image/vnd.microsoft.icon"}:
        return raw_bytes, "ico", "image/x-icon", None, None

    try:
        img = Image.open(io.BytesIO(raw_bytes))
        img.verify()

        img = Image.open(io.BytesIO(raw_bytes))

    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or corrupted image file",
        ) from exc

    img = ImageOps.exif_transpose(img)

    max_dim = 2400

    if img.width > max_dim or img.height > max_dim:
        img.thumbnail(
            (max_dim, max_dim),
            Image.Resampling.LANCZOS,
        )

    width, height = img.size

    if getattr(img, "is_animated", False) and content_type == "image/gif":
        return raw_bytes, "gif", "image/gif", width, height

    if img.mode not in ("RGB", "RGBA"):
        img = img.convert(
            "RGBA" if "A" in img.getbands() else "RGB"
        )

    out = io.BytesIO()

    img.save(
        out,
        format="WEBP",
        quality=86,
        method=4,
    )

    return out.getvalue(), "webp", "image/webp", width, height


async def validate_and_store_upload(
    file: UploadFile,
    kind: str = "image",
) -> StoredFile:

    settings = get_settings()
    backend = get_storage_backend()

    original_name = Path(file.filename or "upload").name[:200]
    content_type = (
        (file.content_type or "")
        .lower()
        .split(";")[0]
        .strip()
    )

    raw_bytes = await file.read()

    if not raw_bytes:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty",
        )

    uid = uuid.uuid4().hex

    # IMAGE UPLOAD
    if kind == "image":

        if len(raw_bytes) > settings.MAX_IMAGE_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail=(
                    f"Image exceeds max size of "
                    f"{settings.MAX_IMAGE_UPLOAD_BYTES // (1024 * 1024)} MB"
                ),
            )

        if content_type not in ALLOWED_IMAGE_MIMES:
            try:
                probe = Image.open(io.BytesIO(raw_bytes))
                fmt = (probe.format or "").lower()

                mime_map = {
                    "jpeg": "image/jpeg",
                    "png": "image/png",
                    "webp": "image/webp",
                    "gif": "image/gif",
                    "ico": "image/x-icon",
                }

                content_type = mime_map.get(fmt, "")

            except Exception:
                content_type = ""

        if content_type not in ALLOWED_IMAGE_MIMES:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Unsupported image format. "
                    "Allowed: PNG, JPG, WebP, GIF, ICO"
                ),
            )

        opt_bytes, ext, final_mime, width, height = _optimize_image(
            raw_bytes,
            content_type,
        )

        filename = f"{uid}.{ext}"
        key = f"images/{filename}"

        url = backend.save_bytes(
            key,
            opt_bytes,
            final_mime,
        )

        return StoredFile(
            storage_key=key,
            url=url,
            filename=filename,
            original_filename=original_name,
            mime_type=final_mime,
            asset_type="image",
            size_bytes=len(opt_bytes),
            width=width,
            height=height,
        )

    # VIDEO UPLOAD
    if kind == "video":

        if len(raw_bytes) > settings.MAX_VIDEO_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail=(
                    f"Video exceeds max size of "
                    f"{settings.MAX_VIDEO_UPLOAD_BYTES // (1024 * 1024)} MB"
                ),
            )

        if content_type not in ALLOWED_VIDEO_MIMES:
            raise HTTPException(
                status_code=400,
                detail="Unsupported video format. Allowed: MP4, WebM, MOV",
            )

        ext = ALLOWED_VIDEO_MIMES[content_type]
        filename = f"{uid}.{ext}"
        key = f"videos/{filename}"

        url = backend.save_bytes(
            key,
            raw_bytes,
            content_type,
        )

        return StoredFile(
            storage_key=key,
            url=url,
            filename=filename,
            original_filename=original_name,
            mime_type=content_type,
            asset_type="video",
            size_bytes=len(raw_bytes),
        )

    # ZIP ARCHIVE UPLOAD
    if kind == "archive":

        if len(raw_bytes) > settings.MAX_ZIP_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail=(
                    f"Source archive exceeds max size of "
                    f"{settings.MAX_ZIP_UPLOAD_BYTES // (1024 * 1024)} MB"
                ),
            )

        if not original_name.lower().endswith(".zip"):
            raise HTTPException(
                status_code=400,
                detail="Only .zip source archives are permitted",
            )

        if content_type and content_type not in ALLOWED_ARCHIVE_MIMES:
            raise HTTPException(
                status_code=400,
                detail="Invalid MIME type for .zip archive",
            )

        if not zipfile.is_zipfile(io.BytesIO(raw_bytes)):
            raise HTTPException(
                status_code=400,
                detail="File is not a valid ZIP archive",
            )

        with zipfile.ZipFile(io.BytesIO(raw_bytes)) as zf:
            total_uncompressed = 0

            for info in zf.infolist():

                if (
                    info.filename.startswith("/")
                    or ".." in Path(info.filename).parts
                ):
                    raise HTTPException(
                        status_code=400,
                        detail="Unsafe path detected inside ZIP archive",
                    )

                total_uncompressed += info.file_size

                if total_uncompressed > 512 * 1024 * 1024:
                    raise HTTPException(
                        status_code=400,
                        detail="Uncompressed archive exceeds safety limit",
                    )

        filename = f"{uid}.zip"
        key = f"archives/{filename}"

        url = backend.save_bytes(
            key,
            raw_bytes,
            "application/zip",
        )

        return StoredFile(
            storage_key=key,
            url=url,
            filename=filename,
            original_filename=original_name,
            mime_type="application/zip",
            asset_type="archive",
            size_bytes=len(raw_bytes),
        )

    raise HTTPException(
        status_code=400,
        detail="Unsupported upload kind",
    )
