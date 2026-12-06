# ANUJ'S WORK — Personal Digital Work Hub + Admin CMS

A full-stack personal digital work showcase and content management platform built for **Anuj Sanjay Wadnere**.

**Core Principle:** Add once in Admin → automatically display on the public website.

## Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide Icons
- **Backend:** Python FastAPI, SQLAlchemy 2.0, Alembic, Argon2 password hashing, Pillow image optimization, Boto3 S3 storage
- **Database:** PostgreSQL (production) or SQLite (zero-config local development)
- **Media Storage:** S3-compatible object storage (`STORAGE_BACKEND=s3`) or persistent local disk (`STORAGE_BACKEND=local`)

## Quick Start (Local Development)

1. **Configure Environment**
   Copy `.env.example` to `.env` and set `SECRET_KEY`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.

2. **Backend Setup**
   ```bash
   cd backend
   uv venv .venv
   .venv\Scripts\activate
   uv pip install -r requirements.txt
   python -m app.cli seed
   uvicorn app.main:app --reload --port 8000
   ```

3. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. **Open in Browser**
   - Public Showcase: `http://localhost:5173/`
   - Private Admin CMS: `http://localhost:5173/admin/login`

## CLI Commands

Run inside `backend/` with the virtualenv active:

- `python -m app.cli seed` — Seed default categories, website settings, and env-configured admin
- `python -m app.cli create-admin --email you@domain.com --name "Anuj Sanjay Wadnere"` — Create or update an admin account securely
- `python -m app.cli backup-db` — Create a timestamped database backup (for PostgreSQL use `pg_dump`)

## Production Deployment

Use `docker-compose.yml` for PostgreSQL + MinIO (S3) + unified FastAPI/SPA container, or run `alembic upgrade head` inside `backend/` followed by `uvicorn app.main:app --host 0.0.0.0 --port 8000`.

