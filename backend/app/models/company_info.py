from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import CHAR, Date, DateTime, Integer, Numeric, SmallInteger, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class VmsCompanyInfo(Base):
    __tablename__ = "vms_companyinfo"

    company_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    company_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    area_code: Mapped[str | None] = mapped_column(String(50), nullable=True)
    corporate_no: Mapped[str | None] = mapped_column(String(20), nullable=True)
    acount_code: Mapped[str | None] = mapped_column(String(100), nullable=True)
    circel: Mapped[str | None] = mapped_column(String(12), nullable=True)
    organigation_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    tax_type: Mapped[str | None] = mapped_column(String(1), nullable=True)
    ob_type: Mapped[str | None] = mapped_column(CHAR(2), nullable=True)

    bussiness_address: Mapped[str | None] = mapped_column(String(500), nullable=True)
    bussiness_email: Mapped[str | None] = mapped_column(String(50), nullable=True)
    bussiness_phone: Mapped[str | None] = mapped_column(String(15), nullable=True)
    bussiness_fax: Mapped[str | None] = mapped_column(String(50), nullable=True)

    headoffice_address: Mapped[str | None] = mapped_column(String(500), nullable=True)
    headoffice_phone: Mapped[str | None] = mapped_column(String(15), nullable=True)
    headoffice_fax: Mapped[str | None] = mapped_column(String(15), nullable=True)
    headoffice_email: Mapped[str | None] = mapped_column(String(50), nullable=True)

    factory_address: Mapped[str | None] = mapped_column(String(500), nullable=True)
    factory_email: Mapped[str | None] = mapped_column(String(50), nullable=True)
    factory_phone: Mapped[str | None] = mapped_column(String(15), nullable=True)
    factory_fax: Mapped[str | None] = mapped_column(String(50), nullable=True)

    md_address: Mapped[str | None] = mapped_column(String(500), nullable=True)
    md_email: Mapped[str | None] = mapped_column(String(50), nullable=True)
    md_phone: Mapped[str | None] = mapped_column(String(115), nullable=True)
    md_fax: Mapped[str | None] = mapped_column(String(50), nullable=True)

    registration_type: Mapped[str | None] = mapped_column(String(20), nullable=True)
    bin_no: Mapped[str | None] = mapped_column(String(50), nullable=True)
    previous_enlistment_no: Mapped[str | None] = mapped_column(String(50), nullable=True)

    curr_ob_bal_vat: Mapped[Decimal | None] = mapped_column(Numeric, nullable=True)
    curr_ob_bal_sd: Mapped[Decimal | None] = mapped_column(Numeric, nullable=True)
    curr_ob_bal_dt: Mapped[date | None] = mapped_column(Date, nullable=True)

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
