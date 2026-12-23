from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import create_access_token, verify_security_word
from app.models.hr_employee import HrEmployee
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.menu import BRANCHES, BRANCH_LABELS, NAV_MENU
from app.modules.auth.schemas import BranchOut, LoginRequest, LoginResponse, SessionUser

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.get("/branches", response_model=list[BranchOut])
def list_branches() -> list[BranchOut]:
    return [BranchOut(**branch) for branch in BRANCHES]


@router.post("/login", response_model=LoginResponse)
def login(
    body: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> LoginResponse:
    if body.branch_code not in BRANCH_LABELS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please select a valid branch.",
        )

    user_name = body.user_name.strip()
    employee = db.scalar(
        select(HrEmployee).where(func.lower(HrEmployee.user_name) == user_name.lower())
    )

    if employee is None or not verify_security_word(body.security_word, employee.security_word):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid User Name or Password. Please try again.",
        )

    if not employee.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is currently inactive. Please contact the system administrator.",
        )

    settings = get_settings()
    expires_minutes = (
        settings.REMEMBER_TOKEN_EXPIRE_MINUTES
        if body.remember_me
        else settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )

    session_user = SessionUser(
        employee_no=employee.employee_no,
        user_name=employee.user_name or user_name,
        full_name=employee.full_name or employee.user_name or user_name,
        company_no=employee.company_no or 1,
        branch_code=body.branch_code,
        branch_name=BRANCH_LABELS[body.branch_code],
    )

    token = create_access_token(
        payload={
            "sub": str(employee.employee_no),
            "employee_no": employee.employee_no,
            "user_name": session_user.user_name,
            "company_no": session_user.company_no,
            "branch_code": session_user.branch_code,
        },
        expires_minutes=expires_minutes,
    )

    response.set_cookie(
        key=settings.COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=not settings.DEBUG,
        max_age=expires_minutes * 60 if body.remember_me else None,
        path="/",
    )

    return LoginResponse(access_token=token, user=session_user)


@router.post("/logout")
def logout(response: Response) -> dict[str, str]:
    settings = get_settings()
    response.delete_cookie(
        key=settings.COOKIE_NAME,
        path="/",
        httponly=True,
        samesite="lax",
        secure=not settings.DEBUG,
    )
    return {"message": "Signed out successfully."}


@router.get("/me", response_model=SessionUser)
def get_me(current_user: SessionUser = Depends(get_current_user)) -> SessionUser:
    return current_user


@router.get("/menu")
def get_menu(current_user: SessionUser = Depends(get_current_user)) -> dict:
    return {
        "user": current_user.model_dump(),
        "menu": NAV_MENU,
    }
