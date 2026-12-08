from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Date, DateTime, Integer, LargeBinary, Numeric, SmallInteger, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class VmsCurrencyInfo(Base):
    __tablename__ = "vms_currencyinfo"

    currency_no: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    currency_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    currency_code: Mapped[str | None] = mapped_column(String(5), nullable=True)
    country_code: Mapped[str | None] = mapped_column(String(16), nullable=True)
    default_rate: Mapped[Decimal | None] = mapped_column(Numeric, nullable=True)
    rate_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    symbol_text: Mapped[str | None] = mapped_column(String(3), nullable=True)
    symbol_image: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    base_currency: Mapped[int | None] = mapped_column(
        SmallInteger, default=1, server_default=text("1"), nullable=True
    )
    active_status: Mapped[int | None] = mapped_column(
        SmallInteger, default=1, server_default=text("1"), nullable=True
    )
    entered_by: Mapped[int | None] = mapped_column(Integer, nullable=True)
    entry_timestamp: Mapped[datetime | None] = mapped_column(
        DateTime, server_default=text("CURRENT_TIMESTAMP"), nullable=True
    )
    updated_by: Mapped[int | None] = mapped_column(Integer, nullable=True)
    update_timestamp: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    company_no: Mapped[int] = mapped_column(
        SmallInteger, default=1, server_default=text("1"), nullable=False
    )
