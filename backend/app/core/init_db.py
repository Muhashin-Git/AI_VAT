import logging
from datetime import datetime, timezone
from threading import Lock

from sqlalchemy import func, select

import app.models  # noqa: F401  # Register all ORM models on Base.metadata
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.hr_employee import HrEmployee

logger = logging.getLogger(__name__)

_init_lock = Lock()
_db_initialized = False


def init_db() -> None:
    """Create missing tables and seed a default admin user if hr_employee is empty."""
    global _db_initialized
    with _init_lock:
        if _db_initialized:
            return

        Base.metadata.create_all(bind=engine)

        settings = get_settings()
        with SessionLocal() as db:
            employee_count = db.scalar(select(func.count(HrEmployee.employee_no))) or 0
            if employee_count == 0 and settings.DEFAULT_ADMIN_USERNAME and settings.DEFAULT_ADMIN_PASSWORD:
                admin_user = HrEmployee(
                    user_name=settings.DEFAULT_ADMIN_USERNAME.strip(),
                    first_name="System",
                    last_name="Admin",
                    security_word=hash_password(settings.DEFAULT_ADMIN_PASSWORD),
                    active_status=1,
                    entered_by="system",
                    entry_timestamp=datetime.now(timezone.utc),
                    company_no=1,
                )
                db.add(admin_user)
                db.commit()
                logger.info(
                    "Seeded default admin account '%s' in hr_employee.",
                    admin_user.user_name,
                )

        _db_initialized = True


def ensure_db_initialized() -> None:
    """Lazily initialize the database if startup initialization did not complete."""
    if not _db_initialized:
        init_db()
