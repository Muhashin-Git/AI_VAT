from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.modules.auth.dependencies import get_current_user
from app.modules.auth.schemas import SessionUser

router = APIRouter(prefix="/ai", tags=["AI Assistant & OCR"])


class AiStatusResponse(BaseModel):
    status: str
    capabilities: list[str]
    requested_by: str


@router.get("/status", response_model=AiStatusResponse)
def ai_status(current_user: SessionUser = Depends(get_current_user)) -> AiStatusResponse:
    return AiStatusResponse(
        status="ready",
        capabilities=[
            "invoice-ocr-extraction",
            "mushak-validation",
            "hs-code-vat-rate-suggestion",
        ],
        requested_by=current_user.user_name,
    )
