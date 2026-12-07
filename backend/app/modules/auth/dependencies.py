from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.hr_employee import HrEmployee
from app.modules.auth.menu import BRANCH_LABELS
from app.modules.auth.schemas import SessionUser

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> SessionUser:
    settings = get_settings()
    token = credentials.credentials if credentials else request.cookies.get(settings.COOKIE_NAME)

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    payload = decode_access_token(token)
    if not payload or "employee_no" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token.",
        )

    employee = db.scalar(
        select(HrEmployee).where(HrEmployee.employee_no == int(payload["employee_no"]))
    )
    if employee is None or not employee.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account is inactive or not found.",
        )

    branch_code = str(payload.get("branch_code", "HEAD_OFFICE"))
    return SessionUser(
        employee_no=employee.employee_no,
        user_name=employee.user_name or "",
        full_name=employee.full_name or employee.user_name or f"Employee #{employee.employee_no}",
        company_no=employee.company_no or 1,
        branch_code=branch_code,
        branch_name=BRANCH_LABELS.get(branch_code, branch_code),
    )
