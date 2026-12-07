from pydantic import BaseModel, Field


class BranchOut(BaseModel):
    code: str
    label: str


class LoginRequest(BaseModel):
    user_name: str = Field(..., min_length=1, max_length=30)
    security_word: str = Field(..., min_length=1, max_length=128)
    branch_code: str = Field(..., min_length=1)
    remember_me: bool = False


class SessionUser(BaseModel):
    employee_no: int
    user_name: str
    full_name: str
    company_no: int
    branch_code: str
    branch_name: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: SessionUser
