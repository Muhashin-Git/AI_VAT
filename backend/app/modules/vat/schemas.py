import base64
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class CompanyInfoBase(BaseModel):
    company_name: str = Field(..., min_length=1, max_length=100)
    area_code: str | None = Field(default=None, max_length=50)
    corporate_no: str | None = Field(default=None, max_length=20)
    acount_code: str | None = Field(default=None, max_length=100)
    circel: str | None = Field(default=None, max_length=12)
    organigation_type: str | None = Field(default=None, max_length=100)
    tax_type: str | None = Field(default=None, max_length=1)
    ob_type: str | None = Field(default=None, max_length=2)

    bussiness_address: str | None = Field(default=None, max_length=500)
    bussiness_email: str | None = Field(default=None, max_length=50)
    bussiness_phone: str | None = Field(default=None, max_length=15)
    bussiness_fax: str | None = Field(default=None, max_length=50)

    headoffice_address: str | None = Field(default=None, max_length=500)
    headoffice_phone: str | None = Field(default=None, max_length=15)
    headoffice_fax: str | None = Field(default=None, max_length=15)
    headoffice_email: str | None = Field(default=None, max_length=50)

    factory_address: str | None = Field(default=None, max_length=500)
    factory_email: str | None = Field(default=None, max_length=50)
    factory_phone: str | None = Field(default=None, max_length=15)
    factory_fax: str | None = Field(default=None, max_length=50)

    md_address: str | None = Field(default=None, max_length=500)
    md_email: str | None = Field(default=None, max_length=50)
    md_phone: str | None = Field(default=None, max_length=115)
    md_fax: str | None = Field(default=None, max_length=50)

    registration_type: str | None = Field(default=None, max_length=20)
    bin_no: str | None = Field(default=None, max_length=50)
    previous_enlistment_no: str | None = Field(default=None, max_length=50)

    curr_ob_bal_vat: Decimal | None = Field(default=None)
    curr_ob_bal_sd: Decimal | None = Field(default=None)
    curr_ob_bal_dt: date | None = Field(default=None)

    active_status: bool = True

    @field_validator("company_name")
    @classmethod
    def validate_company_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Organization / Individual name is required.")
        return cleaned


class CompanyInfoCreate(CompanyInfoBase):
    pass


class CompanyInfoUpdate(CompanyInfoBase):
    pass


class CompanyInfoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    company_id: int
    company_name: str | None
    area_code: str | None
    corporate_no: str | None
    acount_code: str | None
    circel: str | None
    organigation_type: str | None
    tax_type: str | None
    ob_type: str | None

    bussiness_address: str | None
    bussiness_email: str | None
    bussiness_phone: str | None
    bussiness_fax: str | None

    headoffice_address: str | None
    headoffice_phone: str | None
    headoffice_fax: str | None
    headoffice_email: str | None

    factory_address: str | None
    factory_email: str | None
    factory_phone: str | None
    factory_fax: str | None

    md_address: str | None
    md_email: str | None
    md_phone: str | None
    md_fax: str | None

    registration_type: str | None
    bin_no: str | None
    previous_enlistment_no: str | None

    curr_ob_bal_vat: Decimal | None
    curr_ob_bal_sd: Decimal | None
    curr_ob_bal_dt: date | None

    active_status: int | None
    entered_by: int | None
    entry_timestamp: datetime | None
    updated_by: int | None
    update_timestamp: datetime | None
    company_no: int

    @field_validator("ob_type", mode="before")
    @classmethod
    def strip_char_ob_type(cls, value: str | None) -> str | None:
        if isinstance(value, str):
            return value.strip() or None
        return value


def _detect_image_mime(raw: bytes) -> str:
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if raw.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if raw.startswith((b"GIF87a", b"GIF89a")):
        return "image/gif"
    if raw.startswith(b"RIFF") and raw[8:12] == b"WEBP":
        return "image/webp"
    if raw.lstrip().startswith(b"<svg"):
        return "image/svg+xml"
    return "image/png"


class CurrencyInfoBase(BaseModel):
    currency_name: str = Field(..., min_length=1, max_length=100)
    currency_code: str | None = Field(default=None, max_length=5)
    country_code: str | None = Field(default=None, max_length=16)
    default_rate: Decimal | None = Field(default=None, ge=Decimal("0"))
    rate_date: date | None = Field(default=None)
    symbol_text: str | None = Field(default=None, max_length=3)
    symbol_image_base64: str | None = Field(default=None)
    base_currency: bool = False
    active_status: bool = True

    @field_validator("currency_name")
    @classmethod
    def validate_currency_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Currency name is required.")
        return cleaned


class CurrencyInfoCreate(CurrencyInfoBase):
    pass


class CurrencyInfoUpdate(CurrencyInfoBase):
    pass


class CurrencyInfoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    currency_no: int
    currency_name: str | None
    currency_code: str | None
    country_code: str | None
    default_rate: Decimal | None
    rate_date: date | None
    symbol_text: str | None
    symbol_image_base64: str | None = None
    base_currency: int | None
    active_status: int | None
    entered_by: int | None
    entry_timestamp: datetime | None
    updated_by: int | None
    update_timestamp: datetime | None
    company_no: int

    @classmethod
    def from_orm_record(cls, record: object) -> "CurrencyInfoOut":
        out = cls.model_validate(record)
        raw_img = getattr(record, "symbol_image", None)
        if isinstance(raw_img, (bytes, bytearray)) and len(raw_img) > 0:
            raw_bytes = bytes(raw_img)
            mime = _detect_image_mime(raw_bytes)
            b64 = base64.b64encode(raw_bytes).decode("ascii")
            out.symbol_image_base64 = f"data:{mime};base64,{b64}"
        else:
            out.symbol_image_base64 = None
        return out


class LovOption(BaseModel):
    value: str
    label: str


class ItemLovsResponse(BaseModel):
    hs_codes: list[LovOption]
    prod_types: list[LovOption]
    pack_mat_types: list[LovOption]
    uoms: list[LovOption]
    low_uoms: list[LovOption]
    blisters: list[LovOption]


class ItemInfoBase(BaseModel):
    item_code: str | None = Field(default=None, max_length=15)
    item_name_local: str = Field(..., min_length=1, max_length=500)
    item_name_foreign: str | None = Field(default=None, max_length=200)
    hs_code: str | None = Field(default=None, max_length=50)
    item_type: str = Field(..., min_length=1, max_length=1)
    rm_type: str | None = Field(default=None, max_length=10)
    uom_no: str = Field(..., min_length=1, max_length=5)

    unit_price_local: Decimal | None = Field(default=None)
    unit_price_foreign: Decimal | None = Field(default=None)
    unit_price_tender: Decimal | None = Field(default=None)
    rough_price: Decimal | None = Field(default=None)

    prod_type_no: str | None = Field(default=None, max_length=20)
    pack_mat_type: str | None = Field(default=None, max_length=20)
    ref_item_no: str | None = Field(default=None, max_length=21)

    vat_type: str | None = Field(default="P", max_length=2)
    sales_local_vat_pct: Decimal | None = Field(default=None)
    sales_export_vat_pct: Decimal | None = Field(default=None)
    purchase_local_vat_pct: Decimal | None = Field(default=None)
    purchase_import_vat_pct: Decimal | None = Field(default=None)

    sales_local_vat_amt: Decimal | None = Field(default=None)
    sales_export_vat_amt: Decimal | None = Field(default=None)
    purchase_local_vat_amt: Decimal | None = Field(default=None)
    purchase_import_vat_amt: Decimal | None = Field(default=None)

    sd_flag: bool = False
    sd_pct: Decimal | None = Field(default=None)
    sd_amt: Decimal | None = Field(default=None)

    vat_flag: bool = True
    rebatable: bool = False

    pack_size_local: str | None = Field(default=None, max_length=30)
    pack_size_foreign: str | None = Field(default=None, max_length=30)
    pack_size_sample: str | None = Field(default=None, max_length=30)

    low_uom_no: str | None = Field(default=None, max_length=12)
    conv_qty: Decimal | None = Field(default=None)
    item_code_ho: str | None = Field(default=None, max_length=8)
    blister_no: str | None = Field(default=None, max_length=18)
    nature_id: str | None = Field(default=None, max_length=20)
    branch_flag: str | None = Field(default=None, max_length=2)
    prod_grade: str | None = Field(default=None, max_length=2)
    prod_size: str | None = Field(default=None, max_length=20)

    exempt_flg: bool = False
    othrebt_flag: bool = False
    item_flag: bool = False
    stop_flag: bool = False

    symbol_image_base64: str | None = Field(default=None)
    sl_no: int | None = Field(default=None)
    active_status: bool = True

    @field_validator("item_name_local")
    @classmethod
    def validate_item_name_local(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Item Name (Local) is required.")
        return cleaned

    @field_validator("item_type")
    @classmethod
    def validate_item_type(cls, value: str) -> str:
        cleaned = value.strip().upper()
        if cleaned not in {"P", "K", "R", "O"}:
            raise ValueError("Item Type must be P, K, R, or O.")
        return cleaned

    @field_validator("uom_no")
    @classmethod
    def validate_uom_no(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("UOM is required.")
        return cleaned


class ItemInfoCreate(ItemInfoBase):
    pass


class ItemInfoUpdate(ItemInfoBase):
    pass


class ItemInfoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    item_no: int
    item_code: str | None
    item_name_local: str
    item_name_foreign: str | None
    hs_code: str | None
    item_type: str
    rm_type: str | None
    uom_no: str

    unit_price_local: Decimal | None
    unit_price_foreign: Decimal | None
    unit_price_tender: Decimal | None
    rough_price: Decimal | None

    prod_type_no: str | None
    pack_mat_type: str | None
    ref_item_no: str | None

    vat_type: str | None
    sales_local_vat_pct: Decimal | None
    sales_export_vat_pct: Decimal | None
    purchase_local_vat_pct: Decimal | None
    purchase_import_vat_pct: Decimal | None

    sales_local_vat_amt: Decimal | None
    sales_export_vat_amt: Decimal | None
    purchase_local_vat_amt: Decimal | None
    purchase_import_vat_amt: Decimal | None

    sd_flag: str | None
    sd_pct: Decimal | None
    sd_amt: Decimal | None

    vat_flag: int | None
    rebatable: int | None

    pack_size_local: str | None
    pack_size_foreign: str | None
    pack_size_sample: str | None

    low_uom_no: str | None
    conv_qty: Decimal | None
    item_code_ho: str | None
    blister_no: str | None
    nature_id: str | None
    branch_flag: str | None
    prod_grade: str | None
    prod_size: str | None

    exempt_flg: int | None
    othrebt_flag: int | None
    item_flag: int | None
    stop_flag: int | None

    symbol_image_base64: str | None = None
    sl_no: int | None

    active_status: int | None
    entered_by: int | None
    entry_timestamp: datetime | None
    updated_by: int | None
    update_timestamp: datetime | None
    company_no: int

    @classmethod
    def from_orm_record(cls, record: object) -> "ItemInfoOut":
        out = cls.model_validate(record)
        raw_img = getattr(record, "symbol_image", None)
        if isinstance(raw_img, (bytes, bytearray)) and len(raw_img) > 0:
            raw_bytes = bytes(raw_img)
            mime = _detect_image_mime(raw_bytes)
            b64 = base64.b64encode(raw_bytes).decode("ascii")
            out.symbol_image_base64 = f"data:{mime};base64,{b64}"
        else:
            out.symbol_image_base64 = None
        return out
