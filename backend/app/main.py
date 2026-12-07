from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.routers import admin_categories, admin_media, admin_projects, admin_settings, auth, public
from app.seed import seed_defaults

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_defaults(db)
    if settings.STORAGE_BACKEND.lower() == "local":
        Path(settings.LOCAL_STORAGE_DIR).mkdir(parents=True, exist_ok=True)
    yield


app = FastAPI(
    title="ANUJ'S WORK API",
    version="1.0.0",
    docs_url="/api/docs" if settings.ENVIRONMENT != "production" else None,
    redoc_url=None,
    lifespan=lifespan,
)

allowed_origins = [
    settings.FRONTEND_URL.rstrip("/"),
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(dict.fromkeys(allowed_origins)),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Requested-With"],
)


@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


app.include_router(auth.router)
app.include_router(public.router)
app.include_router(admin_projects.router)
app.include_router(admin_categories.router)
app.include_router(admin_media.router)
app.include_router(admin_settings.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "app": settings.APP_NAME}


# Serve persistent local media storage
if settings.STORAGE_BACKEND.lower() == "local":
    media_dir = Path(settings.LOCAL_STORAGE_DIR).resolve()
    media_dir.mkdir(parents=True, exist_ok=True)
    app.mount(settings.PUBLIC_MEDIA_BASE_URL, StaticFiles(directory=str(media_dir)), name="media")

# Serve built frontend SPA in production if frontend/dist exists
frontend_dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if frontend_dist.is_dir():
    assets_dir = frontend_dist / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        if full_path.startswith("api/") or full_path.startswith("media/"):
            raise HTTPException(status_code=404, detail="Not found")
        candidate = (frontend_dist / full_path).resolve()
        if full_path and str(candidate).startswith(str(frontend_dist.resolve())) and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(frontend_dist / "index.html")

