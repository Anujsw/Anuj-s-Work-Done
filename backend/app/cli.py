import argparse
import getpass
import shutil
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import select

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.models import AdminUser
from app.security import hash_password
from app.seed import seed_defaults


def cmd_seed() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_defaults(db)
    print("Database defaults seeded successfully.")


def cmd_create_admin(email: str, name: str, password: str | None) -> None:
    Base.metadata.create_all(bind=engine)
    if not password:
        password = getpass.getpass("Admin password (min 8 chars): ")
        confirm = getpass.getpass("Confirm password: ")
        if password != confirm:
            raise SystemExit("Passwords do not match.")
    if len(password) < 8:
        raise SystemExit("Password must be at least 8 characters.")

    normalized = email.strip().lower()
    with SessionLocal() as db:
        existing = db.scalar(select(AdminUser).where(AdminUser.email == normalized))
        if existing:
            existing.name = name.strip()
            existing.password_hash = hash_password(password)
            existing.is_active = True
            existing.failed_login_attempts = 0
            existing.locked_until = None
            print(f"Updated administrator account: {normalized}")
        else:
            db.add(
                AdminUser(
                    name=name.strip(),
                    email=normalized,
                    password_hash=hash_password(password),
                    role="Owner & Administrator",
                )
            )
            print(f"Created administrator account: {normalized}")
        db.commit()


def cmd_backup_db(output_dir: str) -> None:
    cfg = get_settings()
    if not cfg.DATABASE_URL.startswith("sqlite:///"):
        print("For PostgreSQL, use pg_dump $DATABASE_URL > backup.sql")
        return
    src = Path(cfg.DATABASE_URL.replace("sqlite:///", "", 1)).resolve()
    if not src.exists():
        raise SystemExit(f"Database file not found: {src}")
    dest_dir = Path(output_dir).resolve()
    dest_dir.mkdir(parents=True, exist_ok=True)
    ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    dest = dest_dir / f"anujs_work_{ts}.db"
    shutil.copy2(src, dest)
    print(f"Database backed up to: {dest}")


def main() -> None:
    parser = argparse.ArgumentParser(description="ANUJ'S WORK admin CLI")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("seed", help="Seed default categories, settings, and env admin")

    ca = sub.add_parser("create-admin", help="Create or update an administrator account")
    ca.add_argument("--email", required=True)
    ca.add_argument("--name", default="Anuj Sanjay Wadnere")
    ca.add_argument("--password", default=None)

    bk = sub.add_parser("backup-db", help="Create a timestamped SQLite database backup")
    bk.add_argument("--output-dir", default="./data/backups")

    args = parser.parse_args()
    if args.command == "seed":
        cmd_seed()
    elif args.command == "create-admin":
        cmd_create_admin(args.email, args.name, args.password)
    elif args.command == "backup-db":
        cmd_backup_db(args.output_dir)


if __name__ == "__main__":
    main()

