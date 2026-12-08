import base64
import binascii
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.company_info import VmsCompanyInfo
from app.models.currency_info import VmsCurrencyInfo
from app.models.item_info import VmsItemInfo
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.schemas import SessionUser
from app.modules.vat.schemas import (
    CompanyInfoBase,
    CompanyInfoCreate,
    CompanyInfoOut,
    CompanyInfoUpdate,
    CurrencyInfoBase,
    CurrencyInfoCreate,
    CurrencyInfoOut,
    CurrencyInfoUpdate,
    ItemInfoBase,
    ItemInfoCreate,
    ItemInfoOut,
    ItemInfoUpdate,
    ItemLovsResponse,
    LovOption,
)

router = APIRouter(prefix="/vat", tags=["VAT Management"])


class VatCalcRequest(BaseModel):
    base_amount: Decimal = Field(..., ge=Decimal("0"), description="Taxable base value")
    sd_rate: Decimal = Field(default=Decimal("0"), ge=Decimal("0"), description="Supplementary Duty %")
    vat_rate: Decimal = Field(default=Decimal("15"), ge=Decimal("0"), description="VAT % (default 15%)")


class VatCalcResponse(BaseModel):
    base_amount: Decimal
    sd_amount: Decimal
    vatable_amount: Decimal
    vat_amount: Decimal
    total_amount: Decimal


def _q2(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def _clean_str(value: str | None) -> str | None:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


def _apply_company_fields(record: VmsCompanyInfo, body: CompanyInfoBase) -> None:
    record.company_name = body.company_name.strip()
    record.area_code = _clean_str(body.area_code)
    record.corporate_no = _clean_str(body.corporate_no)
    record.acount_code = _clean_str(body.acount_code)
    record.circel = _clean_str(body.circel)
    record.organigation_type = _clean_str(body.organigation_type)
    record.tax_type = _clean_str(body.tax_type)
    record.ob_type = _clean_str(body.ob_type)

    record.bussiness_address = _clean_str(body.bussiness_address)
    record.bussiness_email = _clean_str(body.bussiness_email)
    record.bussiness_phone = _clean_str(body.bussiness_phone)
    record.bussiness_fax = _clean_str(body.bussiness_fax)

    record.headoffice_address = _clean_str(body.headoffice_address)
    record.headoffice_phone = _clean_str(body.headoffice_phone)
    record.headoffice_fax = _clean_str(body.headoffice_fax)
    record.headoffice_email = _clean_str(body.headoffice_email)

    record.factory_address = _clean_str(body.factory_address)
    record.factory_email = _clean_str(body.factory_email)
    record.factory_phone = _clean_str(body.factory_phone)
    record.factory_fax = _clean_str(body.factory_fax)

    record.md_address = _clean_str(body.md_address)
    record.md_email = _clean_str(body.md_email)
    record.md_phone = _clean_str(body.md_phone)
    record.md_fax = _clean_str(body.md_fax)

    record.registration_type = _clean_str(body.registration_type)
    record.bin_no = _clean_str(body.bin_no)
    record.previous_enlistment_no = _clean_str(body.previous_enlistment_no)

    record.curr_ob_bal_vat = body.curr_ob_bal_vat
    record.curr_ob_bal_sd = body.curr_ob_bal_sd
    record.curr_ob_bal_dt = body.curr_ob_bal_dt

    record.active_status = 1 if body.active_status else 0


@router.post("/calculate", response_model=VatCalcResponse)
def calculate_vat(body: VatCalcRequest) -> VatCalcResponse:
    """Deterministic SD + VAT calculator using Decimal precision."""
    sd_amount = _q2(body.base_amount * body.sd_rate / Decimal("100"))
    vatable_amount = _q2(body.base_amount + sd_amount)
    vat_amount = _q2(vatable_amount * body.vat_rate / Decimal("100"))
    total_amount = _q2(vatable_amount + vat_amount)

    return VatCalcResponse(
        base_amount=_q2(body.base_amount),
        sd_amount=sd_amount,
        vatable_amount=vatable_amount,
        vat_amount=vat_amount,
        total_amount=total_amount,
    )


@router.get("/companies", response_model=list[CompanyInfoOut])
def list_companies(
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[VmsCompanyInfo]:
    stmt = (
        select(VmsCompanyInfo)
        .where(VmsCompanyInfo.company_no == current_user.company_no)
        .order_by(VmsCompanyInfo.company_id.desc())
    )
    return list(db.scalars(stmt).all())


@router.post("/companies", response_model=CompanyInfoOut, status_code=status.HTTP_201_CREATED)
def create_company(
    body: CompanyInfoCreate,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> VmsCompanyInfo:
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    company = VmsCompanyInfo(
        entered_by=current_user.employee_no,
        entry_timestamp=now,
        updated_by=None,
        update_timestamp=None,
        company_no=current_user.company_no,
    )
    _apply_company_fields(company, body)
    db.add(company)
    db.commit()
    db.refresh(company)
    return company


@router.put("/companies/{company_id}", response_model=CompanyInfoOut)
def update_company(
    company_id: int,
    body: CompanyInfoUpdate,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> VmsCompanyInfo:
    company = db.scalar(
        select(VmsCompanyInfo).where(
            VmsCompanyInfo.company_id == company_id,
            VmsCompanyInfo.company_no == current_user.company_no,
        )
    )
    if company is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company record not found.")

    _apply_company_fields(company, body)
    company.updated_by = current_user.employee_no
    company.update_timestamp = datetime.now(timezone.utc).replace(tzinfo=None)

    db.commit()
    db.refresh(company)
    return company


@router.delete("/companies/{company_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_company(
    company_id: int,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    company = db.scalar(
        select(VmsCompanyInfo).where(
            VmsCompanyInfo.company_id == company_id,
            VmsCompanyInfo.company_no == current_user.company_no,
        )
    )
    if company is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company record not found.")

    db.delete(company)
    db.commit()


MAX_SYMBOL_IMAGE_BYTES = 512 * 1024  # 512 KB


def _decode_symbol_image(data_url_or_b64: str | None) -> bytes | None:
    if not data_url_or_b64:
        return None
    raw_str = data_url_or_b64.strip()
    if not raw_str:
        return None
    if "," in raw_str and raw_str.lower().startswith("data:"):
        raw_str = raw_str.split(",", 1)[1]
    try:
        decoded = base64.b64decode(raw_str, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid symbol image data.",
        ) from exc
    if len(decoded) > MAX_SYMBOL_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Symbol image exceeds maximum allowed size of 512 KB.",
        )
    return decoded


def _apply_currency_fields(record: VmsCurrencyInfo, body: CurrencyInfoBase) -> None:
    record.currency_name = body.currency_name.strip()
    record.currency_code = _clean_str(body.currency_code)
    record.country_code = _clean_str(body.country_code)
    record.default_rate = body.default_rate
    record.rate_date = body.rate_date
    record.symbol_text = _clean_str(body.symbol_text)
    record.symbol_image = _decode_symbol_image(body.symbol_image_base64)
    record.base_currency = 1 if body.base_currency else 0
    record.active_status = 1 if body.active_status else 0


@router.get("/currencies", response_model=list[CurrencyInfoOut])
def list_currencies(
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CurrencyInfoOut]:
    stmt = (
        select(VmsCurrencyInfo)
        .where(VmsCurrencyInfo.company_no == current_user.company_no)
        .order_by(VmsCurrencyInfo.base_currency.desc().nulls_last(), VmsCurrencyInfo.currency_no.asc())
    )
    records = db.scalars(stmt).all()
    return [CurrencyInfoOut.from_orm_record(r) for r in records]


@router.post("/currencies", response_model=CurrencyInfoOut, status_code=status.HTTP_201_CREATED)
def create_currency(
    body: CurrencyInfoCreate,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CurrencyInfoOut:
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    currency = VmsCurrencyInfo(
        entered_by=current_user.employee_no,
        entry_timestamp=now,
        updated_by=None,
        update_timestamp=None,
        company_no=current_user.company_no,
    )
    _apply_currency_fields(currency, body)
    db.add(currency)
    db.commit()
    db.refresh(currency)
    return CurrencyInfoOut.from_orm_record(currency)


@router.put("/currencies/{currency_no}", response_model=CurrencyInfoOut)
def update_currency(
    currency_no: int,
    body: CurrencyInfoUpdate,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CurrencyInfoOut:
    currency = db.scalar(
        select(VmsCurrencyInfo).where(
            VmsCurrencyInfo.currency_no == currency_no,
            VmsCurrencyInfo.company_no == current_user.company_no,
        )
    )
    if currency is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Currency record not found.")

    _apply_currency_fields(currency, body)
    currency.updated_by = current_user.employee_no
    currency.update_timestamp = datetime.now(timezone.utc).replace(tzinfo=None)

    db.commit()
    db.refresh(currency)
    return CurrencyInfoOut.from_orm_record(currency)


@router.delete("/currencies/{currency_no}", status_code=status.HTTP_204_NO_CONTENT)
def delete_currency(
    currency_no: int,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    currency = db.scalar(
        select(VmsCurrencyInfo).where(
            VmsCurrencyInfo.currency_no == currency_no,
            VmsCurrencyInfo.company_no == current_user.company_no,
        )
    )
    if currency is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Currency record not found.")

    db.delete(currency)
    db.commit()


# ================= Item Setup (VMS_ITEMINFO) =================

DEFAULT_HS_CODES: list[tuple[str, str]] = [
    ("3004.90.99", "3004.90.99 - Medicaments (Pharmaceuticals)"),
    ("3004.20.10", "3004.20.10 - Antibiotics"),
    ("3923.30.90", "3923.30.90 - Plastic Bottles / Containers"),
    ("4819.20.00", "4819.20.00 - Folding Cartons & Boxes"),
    ("7607.19.00", "7607.19.00 - Aluminium Foil (Blister)"),
    ("2106.90.90", "2106.90.90 - Food Preparations"),
    ("3401.11.00", "3401.11.00 - Toilet Soap & Personal Care"),
    ("8471.30.00", "8471.30.00 - Data Processing Machines"),
]

DEFAULT_PROD_TYPES: list[tuple[str, str]] = [
    ("FG", "FG - Finished Goods"),
    ("SEMI", "SEMI - Semi-Finished Goods"),
    ("COMM", "COMM - Commercial / Trading"),
    ("SAMPLE", "SAMPLE - Promotional Sample"),
    ("SERVICE", "SERVICE - VATable Service"),
]

DEFAULT_PACK_MAT_TYPES: list[tuple[str, str]] = [
    ("PRIMARY", "PRIMARY - Primary Packaging"),
    ("SECONDARY", "SECONDARY - Secondary Packaging"),
    ("TERTIARY", "TERTIARY - Tertiary / Master Carton"),
    ("FOIL", "FOIL - Alu / PVC Foil"),
    ("LABEL", "LABEL - Labels & Inserts"),
]

DEFAULT_UOMS: list[tuple[str, str]] = [
    ("PCS", "PCS - Pieces"),
    ("BOX", "BOX - Box"),
    ("PKT", "PKT - Packet"),
    ("CTN", "CTN - Carton"),
    ("STRIP", "STRIP - Strip"),
    ("BTL", "BTL - Bottle"),
    ("TAB", "TAB - Tablet"),
    ("CAP", "CAP - Capsule"),
    ("KG", "KG - Kilogram"),
    ("GM", "GM - Gram"),
    ("MG", "MG - Milligram"),
    ("LTR", "LTR - Litre"),
    ("ML", "ML - Millilitre"),
    ("MTR", "MTR - Meter"),
    ("SET", "SET - Set"),
    ("NOS", "NOS - Numbers"),
]

DEFAULT_BLISTERS: list[tuple[str, str]] = [
    ("ALU-ALU", "ALU-ALU - Alu-Alu Blister"),
    ("PVC-ALU", "PVC-ALU - PVC-Alu Blister"),
    ("PVDC", "PVDC - PVDC Coated Blister"),
    ("STRIP-PACK", "STRIP-PACK - Strip Pack"),
    ("BOTTLE-PACK", "BOTTLE-PACK - Bottle Pack"),
]


def _merge_lov(defaults: list[tuple[str, str]], existing: list[str | None]) -> list[LovOption]:
    seen = {v for v, _ in defaults}
    opts = [LovOption(value=v, label=lbl) for v, lbl in defaults]
    for raw in existing:
        if raw and raw.strip() and raw.strip() not in seen:
            val = raw.strip()
            seen.add(val)
            opts.append(LovOption(value=val, label=val))
    return opts


@router.get("/items/lovs", response_model=ItemLovsResponse)
def get_item_lovs(
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ItemLovsResponse:
    rows = db.execute(
        select(
            VmsItemInfo.hs_code,
            VmsItemInfo.prod_type_no,
            VmsItemInfo.pack_mat_type,
            VmsItemInfo.uom_no,
            VmsItemInfo.low_uom_no,
            VmsItemInfo.blister_no,
        ).where(VmsItemInfo.company_no == current_user.company_no)
    ).all()

    return ItemLovsResponse(
        hs_codes=_merge_lov(DEFAULT_HS_CODES, [r[0] for r in rows]),
        prod_types=_merge_lov(DEFAULT_PROD_TYPES, [r[1] for r in rows]),
        pack_mat_types=_merge_lov(DEFAULT_PACK_MAT_TYPES, [r[2] for r in rows]),
        uoms=_merge_lov(DEFAULT_UOMS, [r[3] for r in rows]),
        low_uoms=_merge_lov(DEFAULT_UOMS, [r[4] for r in rows]),
        blisters=_merge_lov(DEFAULT_BLISTERS, [r[5] for r in rows]),
    )


def _apply_item_fields(record: VmsItemInfo, body: ItemInfoBase) -> None:
    record.item_code = _clean_str(body.item_code)
    record.item_name_local = body.item_name_local.strip()
    record.item_name_foreign = _clean_str(body.item_name_foreign)
    record.hs_code = _clean_str(body.hs_code)
    record.item_type = body.item_type.strip().upper()
    record.rm_type = _clean_str(body.rm_type)
    record.uom_no = body.uom_no.strip()

    record.unit_price_local = body.unit_price_local
    record.unit_price_foreign = body.unit_price_foreign
    record.unit_price_tender = body.unit_price_tender
    record.rough_price = body.rough_price

    record.prod_type_no = _clean_str(body.prod_type_no)
    record.pack_mat_type = _clean_str(body.pack_mat_type)
    record.ref_item_no = _clean_str(body.ref_item_no)

    vat_type = (_clean_str(body.vat_type) or "P").upper()
    record.vat_type = vat_type

    if vat_type == "F":
        record.sales_local_vat_pct = None
        record.sales_export_vat_pct = None
        record.purchase_local_vat_pct = None
        record.purchase_import_vat_pct = None
        record.sd_pct = None

        record.sales_local_vat_amt = body.sales_local_vat_amt
        record.sales_export_vat_amt = body.sales_export_vat_amt
        record.purchase_local_vat_amt = body.purchase_local_vat_amt
        record.purchase_import_vat_amt = body.purchase_import_vat_amt
        record.sd_amt = body.sd_amt
    else:
        record.sales_local_vat_pct = body.sales_local_vat_pct
        record.sales_export_vat_pct = body.sales_export_vat_pct
        record.purchase_local_vat_pct = body.purchase_local_vat_pct
        record.purchase_import_vat_pct = body.purchase_import_vat_pct
        record.sd_pct = body.sd_pct

        record.sales_local_vat_amt = None
        record.sales_export_vat_amt = None
        record.purchase_local_vat_amt = None
        record.purchase_import_vat_amt = None
        record.sd_amt = None

    record.sd_flag = "1" if body.sd_flag else "0"
    record.vat_flag = 1 if body.vat_flag else 0
    record.rebatable = 1 if body.rebatable else 0

    record.pack_size_local = _clean_str(body.pack_size_local)
    record.pack_size_foreign = _clean_str(body.pack_size_foreign)
    record.pack_size_sample = _clean_str(body.pack_size_sample)

    record.low_uom_no = _clean_str(body.low_uom_no)
    record.conv_qty = body.conv_qty
    record.item_code_ho = _clean_str(body.item_code_ho)
    record.blister_no = _clean_str(body.blister_no)
    record.nature_id = _clean_str(body.nature_id)
    record.branch_flag = _clean_str(body.branch_flag)
    record.prod_grade = _clean_str(body.prod_grade)
    record.prod_size = _clean_str(body.prod_size)

    record.exempt_flg = 1 if body.exempt_flg else 0
    record.othrebt_flag = 1 if body.othrebt_flag else 0
    record.item_flag = 1 if body.item_flag else 0
    record.stop_flag = 1 if body.stop_flag else 0

    record.symbol_image = _decode_symbol_image(body.symbol_image_base64)
    record.sl_no = body.sl_no
    record.active_status = 1 if body.active_status else 0


@router.get("/items", response_model=list[ItemInfoOut])
def list_items(
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ItemInfoOut]:
    stmt = (
        select(VmsItemInfo)
        .where(VmsItemInfo.company_no == current_user.company_no)
        .order_by(VmsItemInfo.sl_no.asc().nulls_last(), VmsItemInfo.item_no.desc())
    )
    records = db.scalars(stmt).all()
    return [ItemInfoOut.from_orm_record(r) for r in records]


@router.post("/items", response_model=ItemInfoOut, status_code=status.HTTP_201_CREATED)
def create_item(
    body: ItemInfoCreate,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ItemInfoOut:
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    item = VmsItemInfo(
        entered_by=current_user.employee_no,
        entry_timestamp=now,
        updated_by=None,
        update_timestamp=None,
        company_no=current_user.company_no,
    )
    _apply_item_fields(item, body)
    db.add(item)
    db.commit()
    db.refresh(item)
    return ItemInfoOut.from_orm_record(item)


@router.put("/items/{item_no}", response_model=ItemInfoOut)
def update_item(
    item_no: int,
    body: ItemInfoUpdate,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ItemInfoOut:
    item = db.scalar(
        select(VmsItemInfo).where(
            VmsItemInfo.item_no == item_no,
            VmsItemInfo.company_no == current_user.company_no,
        )
    )
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item record not found.")

    _apply_item_fields(item, body)
    item.updated_by = current_user.employee_no
    item.update_timestamp = datetime.now(timezone.utc).replace(tzinfo=None)

    db.commit()
    db.refresh(item)
    return ItemInfoOut.from_orm_record(item)


@router.delete("/items/{item_no}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(
    item_no: int,
    current_user: SessionUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    item = db.scalar(
        select(VmsItemInfo).where(
            VmsItemInfo.item_no == item_no,
            VmsItemInfo.company_no == current_user.company_no,
        )
    )
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item record not found.")

    db.delete(item)
    db.commit()
