from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user_group import ScUserGroupMst
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.schemas import SessionUser
from app.modules.users.schemas import UserGroupCreate, UserGroupOut, UserGroupUpdate

router = APIRouter(prefix="/users", tags=["Users & Groups"])


@router.get("/groups", response_model=list[UserGroupOut])
def list_user_groups(
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ScUserGroupMst]:
    stmt = (
        select(ScUserGroupMst)
        .where(ScUserGroupMst.company_no == current_user.company_no)
        .order_by(ScUserGroupMst.group_slno.asc().nulls_last(), ScUserGroupMst.group_no.asc())
    )
    return list(db.scalars(stmt).all())


@router.post("/groups", response_model=UserGroupOut, status_code=status.HTTP_201_CREATED)
def create_user_group(
    body: UserGroupCreate,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ScUserGroupMst:
    now = datetime.now(timezone.utc)
    group = ScUserGroupMst(
        group_name=body.group_name.strip(),
        group_slno=body.group_slno,
        group_description=(body.group_description or "").strip() or None,
        active_status=1 if body.active_status else 0,
        entered_by=current_user.employee_no,
        entry_timestamp=now,
        updated_by=None,
        update_timestamp=None,
        company_no=current_user.company_no,
    )
    db.add(group)
    db.commit()
    db.refresh(group)
    return group


@router.put("/groups/{group_no}", response_model=UserGroupOut)
def update_user_group(
    group_no: int,
    body: UserGroupUpdate,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ScUserGroupMst:
    group = db.scalar(
        select(ScUserGroupMst).where(
            ScUserGroupMst.group_no == group_no,
            ScUserGroupMst.company_no == current_user.company_no,
        )
    )
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User group not found.")

    group.group_name = body.group_name.strip()
    group.group_slno = body.group_slno
    group.group_description = (body.group_description or "").strip() or None
    group.active_status = 1 if body.active_status else 0
    group.updated_by = current_user.employee_no
    group.update_timestamp = datetime.now(timezone.utc)

    db.commit()
    db.refresh(group)
    return group


@router.delete("/groups/{group_no}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user_group(
    group_no: int,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    group = db.scalar(
        select(ScUserGroupMst).where(
            ScUserGroupMst.group_no == group_no,
            ScUserGroupMst.company_no == current_user.company_no,
        )
    )
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User group not found.")

    db.delete(group)
    db.commit()
