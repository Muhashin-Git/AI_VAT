from datetime import datetime
from decimal import Decimal

from sqlalchemy import DateTime, Integer, LargeBinary, Numeric, SmallInteger, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class VmsItemInfo(Base):
    __tablename__ = "vms_iteminfo"

    item_no: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    item_code: Mapped[str | None] = mapped_column(String(15), nullable=True)
    item_name_local: Mapped[str] = mapped_column(String(500), nullable=False)
    item_name_foreign: Mapped[str | None] = mapped_column(String(200), nullable=True)
    hs_code: Mapped[str | None] = mapped_column(String(50), nullable=True)
    item_type: Mapped[str] = mapped_column(String(1), nullable=False)
    rm_type: Mapped[str | None] = mapped_column(String(10), nullable=True)
    uom_no: Mapped[str] = mapped_column(String(5), nullable=False)

    unit_price_local: Mapped[Decimal | None] = mapped_column(Numeric(22, 4), nullable=True)
    unit_price_foreign: Mapped[Decimal | None] = mapped_column(Numeric, nullable=True)
    unit_price_tender: Mapped[Decimal | None] = mapped_column(Numeric(22, 11), nullable=True)
    rough_price: Mapped[Decimal | None] = mapped_column(Numeric(22, 3), nullable=True)

    prod_type_no: Mapped[str | None] = mapped_column(String(20), nullable=True)
    pack_mat_type: Mapped[str | None] = mapped_column(String(20), nullable=True)
    ref_item_no: Mapped[str | None] = mapped_column(String(21), nullable=True)

    sales_local_vat_pct: Mapped[Decimal | None] = mapped_column(Numeric(22, 3), nullable=True)
    sales_export_vat_pct: Mapped[Decimal | None] = mapped_column(Numeric(22, 3), nullable=True)
    purchase_local_vat_pct: Mapped[Decimal | None] = mapped_column(Numeric(22, 3), nullable=True)
    purchase_import_vat_pct: Mapped[Decimal | None] = mapped_column(Numeric(22, 3), nullable=True)

    sales_local_vat_amt: Mapped[Decimal | None] = mapped_column(Numeric(22, 3), nullable=True)
    sales_export_vat_amt: Mapped[Decimal | None] = mapped_column(Numeric(22, 3), nullable=True)
    purchase_local_vat_amt: Mapped[Decimal | None] = mapped_column(Numeric(22, 3), nullable=True)
    purchase_import_vat_amt: Mapped[Decimal | None] = mapped_column(Numeric(22, 3), nullable=True)

    sd_flag: Mapped[str | None] = mapped_column(String(4), nullable=True)
    sd_pct: Mapped[Decimal | None] = mapped_column(Numeric(22, 3), nullable=True)
    sd_amt: Mapped[Decimal | None] = mapped_column(Numeric(22, 3), nullable=True)

    vat_flag: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    rebatable: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)

    pack_size_local: Mapped[str | None] = mapped_column(String(30), nullable=True)
    pack_size_foreign: Mapped[str | None] = mapped_column(String(30), nullable=True)
    pack_size_sample: Mapped[str | None] = mapped_column(String(30), nullable=True)

    low_uom_no: Mapped[str | None] = mapped_column(String(12), nullable=True)
    conv_qty: Mapped[Decimal | None] = mapped_column(Numeric(22, 3), nullable=True)
    item_code_ho: Mapped[str | None] = mapped_column(String(8), nullable=True)
    blister_no: Mapped[str | None] = mapped_column(String(18), nullable=True)
    nature_id: Mapped[str | None] = mapped_column(String(20), nullable=True)
    vat_type: Mapped[str | None] = mapped_column(String(2), nullable=True)
    branch_flag: Mapped[str | None] = mapped_column(String(2), nullable=True)
    prod_grade: Mapped[str | None] = mapped_column(String(2), nullable=True)
    prod_size: Mapped[str | None] = mapped_column(String(20), nullable=True)

    exempt_flg: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    othrebt_flag: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    item_flag: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    stop_flag: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)

    symbol_image: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    sl_no: Mapped[int | None] = mapped_column(Integer, nullable=True)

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
