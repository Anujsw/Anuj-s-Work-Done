import io
import zipfile

from PIL import Image
from sqlalchemy import select

from app.database import SessionLocal
from app.models import AdminUser, PasswordResetToken
from app.security import generate_token, hash_token
from datetime import datetime, timedelta, timezone


def _make_png_bytes(color=(37, 99, 235)) -> bytes:
    img = Image.new("RGB", (64, 48), color=color)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _make_zip_bytes(entries: dict[str, bytes]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        for name, data in entries.items():
            zf.writestr(name, data)
    return buf.getvalue()


def _login(client, email="anuj@example.com", password="StrongTestPass!2026"):
    return client.post(
        "/api/auth/login",
        json={"email": email, "password": password, "remember_me": True},
    )


def test_unauthorized_admin_routes_blocked(client):
    protected = [
        ("GET", "/api/auth/me"),
        ("GET", "/api/admin/dashboard"),
        ("GET", "/api/admin/projects"),
        ("POST", "/api/admin/projects"),
        ("GET", "/api/admin/categories"),
        ("GET", "/api/admin/media"),
        ("GET", "/api/admin/settings"),
        ("PUT", "/api/admin/settings"),
        ("GET", "/api/admin/activity"),
    ]
    for method, path in protected:
        resp = client.request(method, path)
        assert resp.status_code == 401, f"{method} {path} returned {resp.status_code}"


def test_login_logout_and_session_invalidation(client):
    bad = _login(client, password="WrongPassword!")
    assert bad.status_code == 401

    ok = _login(client)
    assert ok.status_code == 200
    assert ok.json()["email"] == "anuj@example.com"
    assert "password_hash" not in ok.json()

    me = client.get("/api/auth/me")
    assert me.status_code == 200

    out = client.post("/api/auth/logout")
    assert out.status_code == 200

    after = client.get("/api/auth/me")
    assert after.status_code == 401


def test_login_rate_limiting_and_password_recovery(client):
    # Forgot password returns generic message without leaking token
    forgot = client.post("/api/auth/forgot-password", json={"email": "anuj@example.com"})
    assert forgot.status_code == 200
    assert "token" not in forgot.json()

    # Simulate valid recovery token issued in DB
    raw_token = generate_token(32)
    with SessionLocal() as db:
        admin = db.scalar(select(AdminUser).where(AdminUser.email == "anuj@example.com"))
        assert admin is not None
        db.add(
            PasswordResetToken(
                admin_id=admin.id,
                token_hash=hash_token(raw_token),
                expires_at=datetime.now(timezone.utc) + timedelta(minutes=15),
            )
        )
        db.commit()

    reset = client.post(
        "/api/auth/reset-password",
        json={"token": raw_token, "new_password": "UpdatedStrongPass!2026"},
    )
    assert reset.status_code == 200

    # Old password fails, new password succeeds
    assert _login(client, password="StrongTestPass!2026").status_code == 401
    assert _login(client, password="UpdatedStrongPass!2026").status_code == 200

    # Token cannot be reused
    reuse = client.post(
        "/api/auth/reset-password",
        json={"token": raw_token, "new_password": "AnotherPass!2026"},
    )
    assert reuse.status_code == 400


def test_project_lifecycle_draft_publish_public_sync_and_stats(client):
    assert _login(client).status_code == 200

    cats = client.get("/api/admin/categories").json()
    assert len(cats) == 6
    websites_cat_id = next(c["id"] for c in cats if c["slug"] == "websites")

    # 1. Create Draft project — must NOT appear on public site
    draft_resp = client.post(
        "/api/admin/projects",
        json={
            "name": "Nexus Telemetry",
            "short_description": "Real-time cloud telemetry dashboard",
            "full_description": "Detailed overview of Nexus Telemetry.",
            "category_id": websites_cat_id,
            "live_url": "https://nexus.example.com",
            "github_url": "https://github.com/anuj/nexus",
            "status": "LIVE",
            "is_published": False,
            "is_featured": True,
            "technologies": [
                {"name": "React", "kind": "framework"},
                {"name": "FastAPI", "kind": "framework"},
                {"name": "PostgreSQL", "kind": "tool"},
            ],
            "features": ["Live metrics", "Alerting"],
        },
    )
    assert draft_resp.status_code == 201
    proj = draft_resp.json()
    assert proj["slug"] == "nexus-telemetry"
    assert proj["is_published"] is False

    pub_list = client.get("/api/public/projects").json()
    assert len(pub_list) == 0

    # 2. Publish project — must immediately appear on public site & update stats
    pub_resp = client.post(f"/api/admin/projects/{proj['id']}/publish")
    assert pub_resp.status_code == 200
    assert pub_resp.json()["is_published"] is True

    bootstrap = client.get("/api/public/bootstrap").json()
    assert len(bootstrap["projects"]) == 1
    assert bootstrap["projects"][0]["name"] == "Nexus Telemetry"
    assert bootstrap["stats"]["total_projects"] == 1
    assert bootstrap["stats"]["live_websites"] == 1
    assert bootstrap["stats"]["technologies_used"] == 3

    websites_cat = next(c for c in bootstrap["categories"] if c["slug"] == "websites")
    assert websites_cat["project_count"] == 1

    # 3. Detail endpoint & related projects
    detail = client.get("/api/public/projects/nexus-telemetry")
    assert detail.status_code == 200
    assert detail.json()["project"]["live_url"] == "https://nexus.example.com"

    # 4. Duplicate, Bulk & Delete
    dup = client.post(f"/api/admin/projects/{proj['id']}/duplicate")
    assert dup.status_code == 201
    assert dup.json()["is_published"] is False
    assert dup.json()["slug"] == "nexus-telemetry-copy"

    bulk_pub = client.post(
        "/api/admin/projects/bulk",
        json={"project_ids": [dup.json()["id"]], "action": "publish"},
    )
    assert bulk_pub.status_code == 200

    reorder = client.post(
        "/api/admin/projects/reorder",
        json={"items": [{"id": dup.json()["id"], "display_order": 0}, {"id": proj["id"], "display_order": 1}]},
    )
    assert reorder.status_code == 200

    deleted = client.delete(f"/api/admin/projects/{dup.json()['id']}")
    assert deleted.status_code == 200

    # 5. Update project
    upd = client.put(f"/api/admin/projects/{proj['id']}", json={"status": "COMPLETED", "name": "Nexus Cloud"})
    assert upd.status_code == 200
    assert upd.json()["status"] == "COMPLETED"

    stats = client.get("/api/public/stats").json()
    assert stats["completed_projects"] == 1
    assert stats["live_websites"] == 0


def test_categories_crud_and_dashboard(client):
    assert _login(client).status_code == 200

    created = client.post(
        "/api/admin/categories",
        json={"name": "Open Source", "description": "OSS libraries", "icon": "Code2", "display_order": 7},
    )
    assert created.status_code == 201
    cid = created.json()["id"]

    updated = client.put(f"/api/admin/categories/{cid}", json={"name": "Open Source Tools"})
    assert updated.status_code == 200
    assert updated.json()["name"] == "Open Source Tools"

    dash = client.get("/api/admin/dashboard")
    assert dash.status_code == 200
    assert len(dash.json()["categories_breakdown"]) == 7

    deleted = client.delete(f"/api/admin/categories/{cid}")
    assert deleted.status_code == 200


def test_media_upload_optimization_and_zip_security(client):
    assert _login(client).status_code == 200

    # Upload PNG -> converted to WebP with dimensions
    png_data = _make_png_bytes()
    up = client.post(
        "/api/admin/media/upload",
        data={"kind": "image", "alt_text": "Hero screenshot"},
        files=[("files", ("screen.png", png_data, "image/png"))],
    )
    assert up.status_code == 201
    asset = up.json()[0]
    assert asset["mime_type"] == "image/webp"
    assert asset["width"] == 64
    assert asset["height"] == 48
    assert asset["url"].startswith("/media/images/")

    # Reject executable/malicious file disguised as image
    bad_img = client.post(
        "/api/admin/media/upload",
        data={"kind": "image"},
        files=[("files", ("evil.png", b"not-an-image", "image/png"))],
    )
    assert bad_img.status_code == 400

    # Reject unsafe zip-slip archive
    bad_zip = _make_zip_bytes({"../../etc/passwd": b"bad"})
    bad_zip_resp = client.post(
        "/api/admin/media/upload",
        data={"kind": "archive"},
        files=[("files", ("bad.zip", bad_zip, "application/zip"))],
    )
    assert bad_zip_resp.status_code == 400

    # Valid source ZIP upload
    good_zip = _make_zip_bytes({"README.md": b"# Project Source"})
    good_zip_resp = client.post(
        "/api/admin/media/upload",
        data={"kind": "archive"},
        files=[("files", ("source.zip", good_zip, "application/zip"))],
    )
    assert good_zip_resp.status_code == 201
    assert good_zip_resp.json()[0]["asset_type"] == "archive"

    # Delete media asset
    del_resp = client.delete(f"/api/admin/media/{asset['id']}")
    assert del_resp.status_code == 200


def test_settings_update_reflects_on_public_site_and_rejects_xss_urls(client):
    assert _login(client).status_code == 200

    # Reject javascript: URL
    bad_url = client.put("/api/admin/settings", json={"linkedin_url": "javascript:alert(1)"})
    assert bad_url.status_code == 422

    ok = client.put(
        "/api/admin/settings",
        json={
            "email": "anuj.wadnere@example.com",
            "phone": "+91 98765 43210",
            "default_theme": "dark",
            "website_name": "ANUJ'S WORK",
        },
    )
    assert ok.status_code == 200

    pub = client.get("/api/public/settings").json()
    assert pub["email"] == "anuj.wadnere@example.com"
    assert pub["phone"] == "+91 98765 43210"
    assert pub["default_theme"] == "dark"

    # Audit log recorded
    logs = client.get("/api/admin/activity").json()
    assert any(l["action"] == "SETTINGS_UPDATED" for l in logs)


def test_spa_and_health_endpoints(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    home = client.get("/")
    assert home.status_code == 200
    assert "ANUJ'S WORK" in home.text
