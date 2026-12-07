from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class UserGroupBase(BaseModel):
    group_name: str = Field(..., min_length=1, max_length=100)
    group_slno: int | None = Field(default=None, ge=-32768, le=32767)
    group_description: str | None = Field(default=None, max_length=500)
    active_status: bool = True


class UserGroupCreate(UserGroupBase):
    pass


class UserGroupUpdate(UserGroupBase):
    pass


class UserGroupOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    group_no: int
    group_name: str | None
    group_slno: int | None
    group_description: str | None
    active_status: int | None
    entered_by: int | None
    entry_timestamp: datetime | None
    updated_by: int | None
    update_timestamp: datetime | None
    company_no: int
