from datetime import datetime

from sqlalchemy import DateTime, LargeBinary, SmallInteger, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class HrEmployee(Base):
    __tablename__ = "hr_employee"

    employee_no: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_define_emp_no: Mapped[str | None] = mapped_column(String(16), nullable=True)
    social_security_no: Mapped[str | None] = mapped_column(String(20), nullable=True)
    national_security_id: Mapped[str | None] = mapped_column(String(20), nullable=True)
    name_title: Mapped[str | None] = mapped_column(String(16), nullable=True)
    first_name: Mapped[str | None] = mapped_column(String(30), nullable=True)
    middle_name: Mapped[str | None] = mapped_column(String(30), nullable=True)
    last_name: Mapped[str | None] = mapped_column(String(30), nullable=True)
    fathers_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    mothers_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    mobile: Mapped[str | None] = mapped_column(String(50), nullable=True)
    employee_type: Mapped[str | None] = mapped_column(String(16), nullable=True)
    dept_no: Mapped[str | None] = mapped_column(String(16), nullable=True)
    rank_code: Mapped[str | None] = mapped_column(String(16), nullable=True)
    gender: Mapped[str | None] = mapped_column(String(16), nullable=True)
    religion: Mapped[str | None] = mapped_column(String(16), nullable=True)
    marital_status: Mapped[str | None] = mapped_column(String(16), nullable=True)
    nationality: Mapped[str | None] = mapped_column(String(16), nullable=True)
    user_name: Mapped[str | None] = mapped_column(String(30), nullable=True)
    security_word: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    secret_question_id: Mapped[str | None] = mapped_column(String(250), nullable=True)
    secret_ques_ans: Mapped[str | None] = mapped_column(String(250), nullable=True)
    eobi_no: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    desig_no: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    rem_user: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    active_status: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    entered_by: Mapped[str | None] = mapped_column(String(16), nullable=True)
    entry_timestamp: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    update_by: Mapped[str | None] = mapped_column(String(16), nullable=True)
    updated_timestamp: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    company_no: Mapped[int] = mapped_column(SmallInteger, default=1)

    @property
    def full_name(self) -> str:
        parts = [self.name_title, self.first_name, self.middle_name, self.last_name]
        return " ".join(p.strip() for p in parts if p and p.strip())

    @property
    def is_active(self) -> bool:
        return self.active_status is None or self.active_status == 1
