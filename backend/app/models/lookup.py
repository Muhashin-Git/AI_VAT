from datetime import datetime
from decimal import Decimal

from sqlalchemy import CHAR, DateTime, ForeignKey, Integer, Numeric, SmallInteger, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class ScLookupMst(Base):
    __tablename__ = "sc_lookupmst"

    lookup_no: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    lookup_name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    lookup_flag: Mapped[str] = mapped_column(CHAR(2), nullable=False)
    active_status: Mapped[int | None] = mapped_column(SmallInteger, default=1, nullable=True)
    entered_by: Mapped[int | None] = mapped_column(Integer, nullable=True)
    entry_timestamp: Mapped[datetime | None] = mapped_column(DateTime(timezone=False), nullable=True)
    updated_by: Mapped[int | None] = mapped_column(Integer, nullable=True)
    update_timestamp: Mapped[datetime | None] = mapped_column(DateTime(timezone=False), nullable=True)
    company_no: Mapped[int] = mapped_column(SmallInteger, default=1, nullable=False)

    children: Mapped[list["ScLookupChd"]] = relationship(
        "ScLookupChd",
        back_populates="master",
        cascade="all, delete-orphan",
        order_by="ScLookupChd.sl_no.asc().nulls_last(), ScLookupChd.lookupchd_no.asc()",
    )


class ScLookupChd(Base):
    __tablename__ = "sc_lookupchd"

    lookupchd_no: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    lookup_no: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("sc_lookupmst.lookup_no"), nullable=True
    )
    chd_name: Mapped[str] = mapped_column(String(300), nullable=False)
    minval: Mapped[Decimal | None] = mapped_column(Numeric, nullable=True)
    maxval: Mapped[Decimal | None] = mapped_column(Numeric, nullable=True)
    sl_no: Mapped[int | None] = mapped_column(Integer, nullable=True)
    chd_flg: Mapped[str | None] = mapped_column(String(2), nullable=True)
    value_type: Mapped[str | None] = mapped_column(String(2), nullable=True)
    chd_code: Mapped[str | None] = mapped_column(String(50), nullable=True)
    description: Mapped[str | None] = mapped_column(String(300), nullable=True)
    active_status: Mapped[int | None] = mapped_column(SmallInteger, default=1, nullable=True)
    entered_by: Mapped[int | None] = mapped_column(Integer, nullable=True)
    entry_timestamp: Mapped[datetime | None] = mapped_column(DateTime(timezone=False), nullable=True)
    updated_by: Mapped[int | None] = mapped_column(Integer, nullable=True)
    update_timestamp: Mapped[datetime | None] = mapped_column(DateTime(timezone=False), nullable=True)
    company_no: Mapped[int] = mapped_column(SmallInteger, default=1, nullable=False)

    master: Mapped[ScLookupMst | None] = relationship("ScLookupMst", back_populates="children")
