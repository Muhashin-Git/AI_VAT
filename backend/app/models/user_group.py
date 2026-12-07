from datetime import datetime

from sqlalchemy import DateTime, Integer, SmallInteger, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class ScUserGroupMst(Base):
    __tablename__ = "sc_usergroupmst"

    group_no: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    group_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    group_slno: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    group_description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    active_status: Mapped[int | None] = mapped_column(SmallInteger, default=1, nullable=True)
    entered_by: Mapped[int | None] = mapped_column(Integer, nullable=True)
    entry_timestamp: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_by: Mapped[int | None] = mapped_column(Integer, nullable=True)
    update_timestamp: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    company_no: Mapped[int] = mapped_column(SmallInteger, default=1)
