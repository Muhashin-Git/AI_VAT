from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter
from pydantic import BaseModel, Field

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
