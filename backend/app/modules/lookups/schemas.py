from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class LookupMstBase(BaseModel):
    lookup_name: str = Field(..., min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    lookup_flag: str = Field(..., min_length=1, max_length=2)
    active_status: bool = True

    @field_validator("lookup_name")
    @classmethod
    def validate_lookup_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Lookup Name is required.")
        return cleaned

    @field_validator("lookup_flag")
    @classmethod
    def validate_lookup_flag(cls, v: str) -> str:
        cleaned = v.strip().upper()
        if not cleaned or len(cleaned) > 2:
            raise ValueError("Lookup Flag must be 1 to 2 characters.")
        return cleaned


class LookupMstCreate(LookupMstBase):
    pass


class LookupMstUpdate(LookupMstBase):
    pass


class LookupChdBase(BaseModel):
    chd_name: str = Field(..., min_length=1, max_length=300)
    chd_code: str | None = Field(default=None, max_length=50)
    sl_no: int | None = Field(default=None, ge=0, le=2147483647)
    minval: Decimal | None = Field(default=None)
    maxval: Decimal | None = Field(default=None)
    chd_flg: str | None = Field(default=None, max_length=2)
    value_type: str | None = Field(default=None, max_length=2)
    description: str | None = Field(default=None, max_length=300)
    active_status: bool = True

    @field_validator("chd_name")
    @classmethod
    def validate_chd_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Child Name is required.")
        return cleaned

    @field_validator("chd_flg", "value_type")
    @classmethod
    def validate_short_flag(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip().upper()
        if not cleaned:
            return None
        if len(cleaned) > 2:
            raise ValueError("Flag/Type must be at most 2 characters.")
        return cleaned

    @model_validator(mode="after")
    def validate_min_max(self) -> "LookupChdBase":
        if self.minval is not None and self.maxval is not None and self.minval > self.maxval:
            raise ValueError("Min Value cannot be greater than Max Value.")
        return self


class LookupChdCreate(LookupChdBase):
    pass


class LookupChdUpdate(LookupChdBase):
    pass


class LookupChdOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    lookupchd_no: int
    lookup_no: int | None
    chd_name: str
    minval: Decimal | None
    maxval: Decimal | None
    sl_no: int | None
    chd_flg: str | None
    value_type: str | None
    chd_code: str | None
    description: str | None
    active_status: int | None
    entered_by: int | None
    entry_timestamp: datetime | None
    updated_by: int | None
    update_timestamp: datetime | None
    company_no: int


class LookupMstOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    lookup_no: int
    lookup_name: str
    description: str | None
    lookup_flag: str
    active_status: int | None
    entered_by: int | None
    entry_timestamp: datetime | None
    updated_by: int | None
    update_timestamp: datetime | None
    company_no: int
    child_count: int = 0
    active_child_count: int = 0

    @field_validator("lookup_flag", mode="before")
    @classmethod
    def strip_char_flag(cls, v: str) -> str:
        return v.strip() if isinstance(v, str) else v


class LookupMstDetailOut(LookupMstOut):
    children: list[LookupChdOut] = Field(default_factory=list)
