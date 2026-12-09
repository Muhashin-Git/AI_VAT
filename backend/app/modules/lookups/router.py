from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_db
from app.models.lookup import ScLookupChd, ScLookupMst
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.schemas import SessionUser
from app.modules.lookups.schemas import (
    LookupChdCreate,
    LookupChdOut,
    LookupChdUpdate,
    LookupMstCreate,
    LookupMstDetailOut,
    LookupMstOut,
    LookupMstUpdate,
)

router = APIRouter(prefix="/lookups", tags=["Basic Setup (Lookup Master-Detail)"])


def _clean_str(value: str | None) -> str | None:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


def _utc_now_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _get_master_or_404(db: Session, lookup_no: int, company_no: int) -> ScLookupMst:
    master = db.scalar(
        select(ScLookupMst).where(
            ScLookupMst.lookup_no == lookup_no,
            ScLookupMst.company_no == company_no,
        )
    )
    if master is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lookup master record not found.",
        )
    return master


def _serialize_master(
    master: ScLookupMst,
    child_count: int = 0,
    active_child_count: int = 0,
) -> LookupMstOut:
    return LookupMstOut(
        lookup_no=master.lookup_no,
        lookup_name=master.lookup_name,
        description=master.description,
        lookup_flag=(master.lookup_flag or "").strip(),
        active_status=master.active_status,
        entered_by=master.entered_by,
        entry_timestamp=master.entry_timestamp,
        updated_by=master.updated_by,
        update_timestamp=master.update_timestamp,
        company_no=master.company_no,
        child_count=child_count,
        active_child_count=active_child_count,
    )


@router.get("", response_model=list[LookupMstOut])
def list_lookup_masters(
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LookupMstOut]:
    masters = list(
        db.scalars(
            select(ScLookupMst)
            .where(ScLookupMst.company_no == current_user.company_no)
            .order_by(ScLookupMst.lookup_no.desc())
        ).all()
    )

    counts_rows = db.execute(
        select(
            ScLookupChd.lookup_no,
            func.count(ScLookupChd.lookupchd_no).label("total"),
            func.count(ScLookupChd.lookupchd_no)
            .filter(ScLookupChd.active_status == 1)
            .label("active"),
        )
        .where(ScLookupChd.company_no == current_user.company_no)
        .group_by(ScLookupChd.lookup_no)
    ).all()
    counts_map = {row.lookup_no: (int(row.total), int(row.active)) for row in counts_rows}

    return [
        _serialize_master(
            m,
            child_count=counts_map.get(m.lookup_no, (0, 0))[0],
            active_child_count=counts_map.get(m.lookup_no, (0, 0))[1],
        )
        for m in masters
    ]


@router.get("/{lookup_no}", response_model=LookupMstDetailOut)
def get_lookup_master_detail(
    lookup_no: int,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LookupMstDetailOut:
    master = db.scalar(
        select(ScLookupMst)
        .options(selectinload(ScLookupMst.children))
        .where(
            ScLookupMst.lookup_no == lookup_no,
            ScLookupMst.company_no == current_user.company_no,
        )
    )
    if master is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lookup master record not found.",
        )

    children = [c for c in master.children if c.company_no == current_user.company_no]
    active_children = sum(1 for c in children if c.active_status == 1)
    return LookupMstDetailOut(
        lookup_no=master.lookup_no,
        lookup_name=master.lookup_name,
        description=master.description,
        lookup_flag=(master.lookup_flag or "").strip(),
        active_status=master.active_status,
        entered_by=master.entered_by,
        entry_timestamp=master.entry_timestamp,
        updated_by=master.updated_by,
        update_timestamp=master.update_timestamp,
        company_no=master.company_no,
        child_count=len(children),
        active_child_count=active_children,
        children=[LookupChdOut.model_validate(c) for c in children],
    )


@router.post("", response_model=LookupMstOut, status_code=status.HTTP_201_CREATED)
def create_lookup_master(
    body: LookupMstCreate,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LookupMstOut:
    master = ScLookupMst(
        lookup_name=body.lookup_name,
        description=_clean_str(body.description),
        lookup_flag=body.lookup_flag,
        active_status=1 if body.active_status else 0,
        entered_by=current_user.employee_no,
        entry_timestamp=_utc_now_naive(),
        updated_by=None,
        update_timestamp=None,
        company_no=current_user.company_no,
    )
    db.add(master)
    db.commit()
    db.refresh(master)
    return _serialize_master(master, child_count=0, active_child_count=0)


@router.put("/{lookup_no}", response_model=LookupMstOut)
def update_lookup_master(
    lookup_no: int,
    body: LookupMstUpdate,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LookupMstOut:
    master = _get_master_or_404(db, lookup_no, current_user.company_no)

    master.lookup_name = body.lookup_name
    master.description = _clean_str(body.description)
    master.lookup_flag = body.lookup_flag
    master.active_status = 1 if body.active_status else 0
    master.updated_by = current_user.employee_no
    master.update_timestamp = _utc_now_naive()

    db.commit()
    db.refresh(master)

    row = db.execute(
        select(
            func.count(ScLookupChd.lookupchd_no).label("total"),
            func.count(ScLookupChd.lookupchd_no)
            .filter(ScLookupChd.active_status == 1)
            .label("active"),
        ).where(
            ScLookupChd.lookup_no == master.lookup_no,
            ScLookupChd.company_no == current_user.company_no,
        )
    ).one()
    return _serialize_master(master, child_count=int(row.total), active_child_count=int(row.active))


@router.delete("/{lookup_no}", status_code=status.HTTP_204_NO_CONTENT)
def delete_lookup_master(
    lookup_no: int,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    master = _get_master_or_404(db, lookup_no, current_user.company_no)
    db.delete(master)
    db.commit()


@router.get("/{lookup_no}/children", response_model=list[LookupChdOut])
def list_lookup_children(
    lookup_no: int,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ScLookupChd]:
    _get_master_or_404(db, lookup_no, current_user.company_no)
    stmt = (
        select(ScLookupChd)
        .where(
            ScLookupChd.lookup_no == lookup_no,
            ScLookupChd.company_no == current_user.company_no,
        )
        .order_by(ScLookupChd.sl_no.asc().nulls_last(), ScLookupChd.lookupchd_no.asc())
    )
    return list(db.scalars(stmt).all())


@router.post(
    "/{lookup_no}/children",
    response_model=LookupChdOut,
    status_code=status.HTTP_201_CREATED,
)
def create_lookup_child(
    lookup_no: int,
    body: LookupChdCreate,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ScLookupChd:
    _get_master_or_404(db, lookup_no, current_user.company_no)

    child = ScLookupChd(
        lookup_no=lookup_no,
        chd_name=body.chd_name,
        chd_code=_clean_str(body.chd_code),
        sl_no=body.sl_no,
        minval=body.minval,
        maxval=body.maxval,
        chd_flg=body.chd_flg,
        value_type=body.value_type,
        description=_clean_str(body.description),
        active_status=1 if body.active_status else 0,
        entered_by=current_user.employee_no,
        entry_timestamp=_utc_now_naive(),
        updated_by=None,
        update_timestamp=None,
        company_no=current_user.company_no,
    )
    db.add(child)
    db.commit()
    db.refresh(child)
    return child


@router.put("/{lookup_no}/children/{lookupchd_no}", response_model=LookupChdOut)
def update_lookup_child(
    lookup_no: int,
    lookupchd_no: int,
    body: LookupChdUpdate,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ScLookupChd:
    _get_master_or_404(db, lookup_no, current_user.company_no)
    child = db.scalar(
        select(ScLookupChd).where(
            ScLookupChd.lookupchd_no == lookupchd_no,
            ScLookupChd.lookup_no == lookup_no,
            ScLookupChd.company_no == current_user.company_no,
        )
    )
    if child is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lookup child record not found.",
        )

    child.chd_name = body.chd_name
    child.chd_code = _clean_str(body.chd_code)
    child.sl_no = body.sl_no
    child.minval = body.minval
    child.maxval = body.maxval
    child.chd_flg = body.chd_flg
    child.value_type = body.value_type
    child.description = _clean_str(body.description)
    child.active_status = 1 if body.active_status else 0
    child.updated_by = current_user.employee_no
    child.update_timestamp = _utc_now_naive()

    db.commit()
    db.refresh(child)
    return child


@router.delete("/{lookup_no}/children/{lookupchd_no}", status_code=status.HTTP_204_NO_CONTENT)
def delete_lookup_child(
    lookup_no: int,
    lookupchd_no: int,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    _get_master_or_404(db, lookup_no, current_user.company_no)
    child = db.scalar(
        select(ScLookupChd).where(
            ScLookupChd.lookupchd_no == lookupchd_no,
            ScLookupChd.lookup_no == lookup_no,
            ScLookupChd.company_no == current_user.company_no,
        )
    )
    if child is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lookup child record not found.",
        )

    db.delete(child)
    db.commit()
