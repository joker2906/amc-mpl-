from pydantic import BaseModel, EmailStr, Field, field_validator
from datetime import datetime
from typing import Optional, List

# ============ USER SCHEMAS ============
class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str = Field(..., min_length=8)

    @field_validator('password')
    @classmethod
    def validate_password(cls, v):
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one digit')
        return v

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    password: Optional[str] = None

class UserResponse(UserBase):
    id: int
    role: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class UserLogin(BaseModel):
    username: str
    password: str

# ============ AMC PLAN SCHEMAS ============
class AMCPlanBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    category: str
    model: str
    serial_no: str = Field(..., min_length=1)
    purchase_date: datetime
    expiry_date: datetime
    coverage: str
    savings: float = Field(default=0, ge=0)
    image_url: Optional[str] = None

class AMCPlanCreate(AMCPlanBase):
    pass

class AMCPlanUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    model: Optional[str] = None
    serial_no: Optional[str] = None
    purchase_date: Optional[datetime] = None
    expiry_date: Optional[datetime] = None
    coverage: Optional[str] = None
    savings: Optional[float] = Field(None, ge=0)
    status: Optional[str] = None
    used_visits: Optional[int] = None
    image_url: Optional[str] = None

class AMCPlanResponse(AMCPlanBase):
    id: int
    user_id: int
    status: str
    approval_status: str
    approved_by: Optional[int] = None
    approval_notes: Optional[str] = None
    total_visits: int
    used_visits: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# ============ MPL PLAN SCHEMAS ============
class MPLPlanBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    product_type: str
    coverage_type: str
    premium: float = Field(..., gt=0)
    start_date: datetime
    end_date: datetime
    description: Optional[str] = None

class MPLPlanCreate(MPLPlanBase):
    pass

class MPLPlanUpdate(BaseModel):
    name: Optional[str] = None
    product_type: Optional[str] = None
    coverage_type: Optional[str] = None
    premium: Optional[float] = Field(None, gt=0)
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: Optional[str] = None
    description: Optional[str] = None

class MPLPlanResponse(MPLPlanBase):
    id: int
    user_id: int
    status: str
    approval_status: str
    approved_by: Optional[int] = None
    approval_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# ============ SERVICE REQUEST SCHEMAS ============
class ServiceRequestBase(BaseModel):
    issue_description: str = Field(..., min_length=5)
    technician_name: Optional[str] = None
    technician_phone: Optional[str] = None
    scheduled_date: Optional[datetime] = None
    cost: float = Field(default=0, ge=0)
    parts_used: Optional[str] = None
    notes: Optional[str] = None

class ServiceRequestCreate(ServiceRequestBase):
    pass

class ServiceRequestUpdate(BaseModel):
    issue_description: Optional[str] = None
    status: Optional[str] = None
    technician_name: Optional[str] = None
    technician_phone: Optional[str] = None
    scheduled_date: Optional[datetime] = None
    completed_date: Optional[datetime] = None
    cost: Optional[float] = Field(None, ge=0)
    parts_used: Optional[str] = None
    notes: Optional[str] = None

class ServiceRequestResponse(ServiceRequestBase):
    id: int
    amc_plan_id: int
    status: str
    completed_date: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# ============ MPL SERVICE REQUESTS ============
class MPLServiceRequestBase(BaseModel):
    service_type: str  # repair, maintenance, inspection
    issue_description: str
    preferred_date: Optional[datetime] = None

class MPLServiceRequestCreate(MPLServiceRequestBase):
    pass

class MPLServiceRequestResponse(MPLServiceRequestBase):
    id: int
    mpl_plan_id: int
    status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# ============ TOKEN SCHEMAS ============
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class TokenData(BaseModel):
    username: Optional[str] = None

# ============ APPROVAL SCHEMAS ============
class ApprovalRequest(BaseModel):
    approval_status: str  # approved or rejected
    approval_notes: Optional[str] = None

class ApprovalResponse(BaseModel):
    id: int
    approval_status: str
    approved_by: Optional[int] = None
    approval_notes: Optional[str] = None
    updated_at: datetime

# ============ RENEWAL REQUEST SCHEMAS ============
class RenewalRequestCreate(BaseModel):
    renewal_type: str = Field(..., min_length=1)  # basic, medium, premium
    current_plan_id: int

class RenewalRequestResponse(BaseModel):
    id: int
    amc_plan_id: int
    renewal_type: str
    status: str
    approved_by: Optional[int] = None
    approval_notes: Optional[str] = None
    renewal_price: float
    requested_date: datetime
    approved_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class RenewalApprovalRequest(BaseModel):
    approval_notes: Optional[str] = None

# ============ ERROR SCHEMAS ============
class ErrorResponse(BaseModel):
    detail: str
    status_code: int
    timestamp: datetime = Field(default_factory=datetime.utcnow)
