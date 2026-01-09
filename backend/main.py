from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from datetime import timedelta, datetime
from typing import List
from contextlib import asynccontextmanager

import models
import schemas
from database import get_db, create_tables, engine
from auth import AuthService
from models import User, AMCPlan, MPLPlan, ServiceRequest, MPLServiceRequest, RenewalRequest

# Create tables on startup
models.Base.metadata.create_all(bind=engine)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    create_tables()
    print("Database tables created")
    yield
    # Shutdown
    print("Application shutdown")

# Initialize FastAPI app
app = FastAPI(
    title="AMC MPL Management API",
    version="2.0.0",
    description="Full-featured API for AMC and MPL plan management",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:8000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============ HEALTH CHECK ============
@app.get("/")
async def root():
    return {"message": "AMC MPL Management API is running", "version": "2.0.0"}

@app.get("/api/health")
async def health_check():
    return {"status": "ok", "message": "API is healthy"}

# ============ AUTHENTICATION ENDPOINTS ============
@app.post("/api/auth/register", response_model=schemas.UserResponse, status_code=status.HTTP_201_CREATED)
async def register(user_create: schemas.UserCreate, db: Session = Depends(get_db)):
    """Register a new user"""
    try:
        # Check if user already exists
        existing_user = db.query(User).filter(
            (User.username == user_create.username) | (User.email == user_create.email)
        ).first()
        
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username or email already registered"
            )

        # Create new user
        hashed_password = AuthService.hash_password(user_create.password)
        db_user = User(
            username=user_create.username,
            email=user_create.email,
            full_name=user_create.full_name,
            hashed_password=hashed_password
        )
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        
        return db_user
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Registration failed: {str(e)}"
        )

@app.post("/api/auth/login", response_model=schemas.Token)
async def login(user_login: schemas.UserLogin, db: Session = Depends(get_db)):
    """User login - returns JWT token"""
    try:
        user = AuthService.authenticate_user(user_login.username, user_login.password, db)
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid username or password"
            )

        access_token_expires = timedelta(minutes=30)
        access_token = AuthService.create_access_token(
            data={"sub": user.username},
            expires_delta=access_token_expires
        )
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": user
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Login failed: {str(e)}"
        )

@app.get("/api/auth/me", response_model=schemas.UserResponse)
async def get_current_user_info(current_user: User = Depends(AuthService.get_current_user)):
    """Get current user information"""
    return current_user

# ============ USER ENDPOINTS ============
@app.get("/api/users/{user_id}", response_model=schemas.UserResponse)
async def get_user(user_id: int, db: Session = Depends(get_db), current_user: User = Depends(AuthService.get_current_user)):
    """Get user details"""
    try:
        if current_user.id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to access this user"
            )
        
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        return user
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving user: {str(e)}"
        )

@app.put("/api/users/{user_id}", response_model=schemas.UserResponse)
async def update_user(
    user_id: int,
    user_update: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Update user information"""
    try:
        if current_user.id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to update this user"
            )
        
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )

        update_data = user_update.dict(exclude_unset=True)
        if "password" in update_data:
            update_data["hashed_password"] = AuthService.hash_password(update_data.pop("password"))

        for field, value in update_data.items():
            setattr(user, field, value)

        db.commit()
        db.refresh(user)
        return user
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error updating user: {str(e)}"
        )

# ============ AMC PLANS ENDPOINTS ============
@app.get("/api/amc-plans", response_model=List[schemas.AMCPlanResponse])
async def get_amc_plans(
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Get all AMC plans for current user"""
    try:
        plans = db.query(AMCPlan).filter(AMCPlan.user_id == current_user.id).all()
        return plans
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving AMC plans: {str(e)}"
        )

@app.get("/api/amc-plans/{plan_id}", response_model=schemas.AMCPlanResponse)
async def get_amc_plan(
    plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Get specific AMC plan"""
    try:
        plan = db.query(AMCPlan).filter(
            (AMCPlan.id == plan_id) & (AMCPlan.user_id == current_user.id)
        ).first()
        
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="AMC plan not found"
            )
        return plan
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving AMC plan: {str(e)}"
        )

@app.post("/api/amc-plans", response_model=schemas.AMCPlanResponse, status_code=status.HTTP_201_CREATED)
async def create_amc_plan(
    plan_create: schemas.AMCPlanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Create new AMC plan"""
    try:
        # Check for duplicate serial number
        existing = db.query(AMCPlan).filter(AMCPlan.serial_no == plan_create.serial_no).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Serial number already exists"
            )

        db_plan = AMCPlan(
            user_id=current_user.id,
            **plan_create.dict()
        )
        db.add(db_plan)
        db.commit()
        db.refresh(db_plan)
        return db_plan
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating AMC plan: {str(e)}"
        )

@app.put("/api/amc-plans/{plan_id}", response_model=schemas.AMCPlanResponse)
async def update_amc_plan(
    plan_id: int,
    plan_update: schemas.AMCPlanUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Update AMC plan"""
    try:
        plan = db.query(AMCPlan).filter(
            (AMCPlan.id == plan_id) & (AMCPlan.user_id == current_user.id)
        ).first()
        
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="AMC plan not found"
            )

        update_data = plan_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(plan, field, value)

        db.commit()
        db.refresh(plan)
        return plan
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error updating AMC plan: {str(e)}"
        )

@app.delete("/api/amc-plans/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_amc_plan(
    plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Delete AMC plan"""
    try:
        plan = db.query(AMCPlan).filter(
            (AMCPlan.id == plan_id) & (AMCPlan.user_id == current_user.id)
        ).first()
        
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="AMC plan not found"
            )

        db.delete(plan)
        db.commit()
        return None
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting AMC plan: {str(e)}"
        )

# ============ MPL PLANS ENDPOINTS ============
@app.get("/api/mpl-plans", response_model=List[schemas.MPLPlanResponse])
async def get_mpl_plans(
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Get all MPL plans for current user"""
    try:
        plans = db.query(MPLPlan).filter(MPLPlan.user_id == current_user.id).all()
        return plans
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving MPL plans: {str(e)}"
        )

@app.get("/api/mpl-plans/{plan_id}", response_model=schemas.MPLPlanResponse)
async def get_mpl_plan(
    plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Get specific MPL plan"""
    try:
        plan = db.query(MPLPlan).filter(
            (MPLPlan.id == plan_id) & (MPLPlan.user_id == current_user.id)
        ).first()
        
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="MPL plan not found"
            )
        return plan
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving MPL plan: {str(e)}"
        )

@app.post("/api/mpl-plans", response_model=schemas.MPLPlanResponse, status_code=status.HTTP_201_CREATED)
async def create_mpl_plan(
    plan_create: schemas.MPLPlanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Create new MPL plan"""
    try:
        db_plan = MPLPlan(
            user_id=current_user.id,
            **plan_create.dict()
        )
        db.add(db_plan)
        db.commit()
        db.refresh(db_plan)
        return db_plan
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating MPL plan: {str(e)}"
        )

@app.put("/api/mpl-plans/{plan_id}", response_model=schemas.MPLPlanResponse)
async def update_mpl_plan(
    plan_id: int,
    plan_update: schemas.MPLPlanUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Update MPL plan"""
    try:
        plan = db.query(MPLPlan).filter(
            (MPLPlan.id == plan_id) & (MPLPlan.user_id == current_user.id)
        ).first()
        
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="MPL plan not found"
            )

        update_data = plan_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(plan, field, value)

        db.commit()
        db.refresh(plan)
        return plan
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error updating MPL plan: {str(e)}"
        )

@app.delete("/api/mpl-plans/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_mpl_plan(
    plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Delete MPL plan"""
    try:
        plan = db.query(MPLPlan).filter(
            (MPLPlan.id == plan_id) & (MPLPlan.user_id == current_user.id)
        ).first()
        
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="MPL plan not found"
            )

        db.delete(plan)
        db.commit()
        return None
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting MPL plan: {str(e)}"
        )

# ============ SERVICE REQUESTS ENDPOINTS ============
@app.post("/api/amc-plans/{plan_id}/service-requests", response_model=schemas.ServiceRequestResponse, status_code=status.HTTP_201_CREATED)
async def create_service_request(
    plan_id: int,
    request_create: schemas.ServiceRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Create service request for AMC plan"""
    try:
        plan = db.query(AMCPlan).filter(
            (AMCPlan.id == plan_id) & (AMCPlan.user_id == current_user.id)
        ).first()
        
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="AMC plan not found"
            )

        db_request = ServiceRequest(
            amc_plan_id=plan_id,
            **request_create.dict()
        )
        db.add(db_request)
        db.commit()
        db.refresh(db_request)
        return db_request
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating service request: {str(e)}"
        )

@app.get("/api/amc-plans/{plan_id}/service-requests", response_model=List[schemas.ServiceRequestResponse])
async def get_service_requests(
    plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Get service requests for a plan"""
    try:
        plan = db.query(AMCPlan).filter(
            (AMCPlan.id == plan_id) & (AMCPlan.user_id == current_user.id)
        ).first()
        
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="AMC plan not found"
            )

        requests = db.query(ServiceRequest).filter(ServiceRequest.amc_plan_id == plan_id).all()
        return requests
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving service requests: {str(e)}"
        )

@app.get("/api/amc-plans/{plan_id}/service-requests/{request_id}", response_model=schemas.ServiceRequestResponse)
async def get_service_request(
    plan_id: int,
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Get specific service request"""
    try:
        plan = db.query(AMCPlan).filter(
            (AMCPlan.id == plan_id) & (AMCPlan.user_id == current_user.id)
        ).first()
        
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="AMC plan not found"
            )

        service_request = db.query(ServiceRequest).filter(
            (ServiceRequest.id == request_id) & (ServiceRequest.amc_plan_id == plan_id)
        ).first()
        
        if not service_request:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Service request not found"
            )
        
        return service_request
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving service request: {str(e)}"
        )

@app.put("/api/amc-plans/{plan_id}/service-requests/{request_id}", response_model=schemas.ServiceRequestResponse)
async def update_service_request(
    plan_id: int,
    request_id: int,
    request_update: schemas.ServiceRequestUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Update service request"""
    try:
        plan = db.query(AMCPlan).filter(
            (AMCPlan.id == plan_id) & (AMCPlan.user_id == current_user.id)
        ).first()
        
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="AMC plan not found"
            )

        service_request = db.query(ServiceRequest).filter(
            (ServiceRequest.id == request_id) & (ServiceRequest.amc_plan_id == plan_id)
        ).first()
        
        if not service_request:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Service request not found"
            )

        update_data = request_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(service_request, field, value)

        db.commit()
        db.refresh(service_request)
        return service_request
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error updating service request: {str(e)}"
        )

@app.delete("/api/amc-plans/{plan_id}/service-requests/{request_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_service_request(
    plan_id: int,
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Delete service request"""
    try:
        plan = db.query(AMCPlan).filter(
            (AMCPlan.id == plan_id) & (AMCPlan.user_id == current_user.id)
        ).first()
        
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="AMC plan not found"
            )

        service_request = db.query(ServiceRequest).filter(
            (ServiceRequest.id == request_id) & (ServiceRequest.amc_plan_id == plan_id)
        ).first()
        
        if not service_request:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Service request not found"
            )

        db.delete(service_request)
        db.commit()
        return None
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting service request: {str(e)}"
        )

# ============ MPL SERVICE REQUEST ENDPOINTS ============
@app.post("/api/mpl-plans/{plan_id}/service-requests", response_model=schemas.MPLServiceRequestResponse, status_code=status.HTTP_201_CREATED)
async def create_mpl_service_request(
    plan_id: int,
    request_data: schemas.MPLServiceRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Create a service request for an MPL plan"""
    try:
        # Check if plan exists and belongs to user
        plan = db.query(MPLPlan).filter(
            (MPLPlan.id == plan_id) & (MPLPlan.user_id == current_user.id)
        ).first()
        
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="MPL plan not found"
            )

        # Create new service request
        new_request = models.MPLServiceRequest(
            mpl_plan_id=plan_id,
            service_type=request_data.service_type,
            issue_description=request_data.issue_description,
            preferred_date=request_data.preferred_date,
            status="pending"
        )
        
        db.add(new_request)
        db.commit()
        db.refresh(new_request)
        return new_request
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating service request: {str(e)}"
        )

@app.get("/api/mpl-plans/{plan_id}/service-requests", response_model=List[schemas.MPLServiceRequestResponse])
async def get_mpl_service_requests(
    plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Get all service requests for an MPL plan"""
    try:
        # Check if plan exists and belongs to user
        plan = db.query(MPLPlan).filter(
            (MPLPlan.id == plan_id) & (MPLPlan.user_id == current_user.id)
        ).first()
        
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="MPL plan not found"
            )

        requests = db.query(models.MPLServiceRequest).filter(
            models.MPLServiceRequest.mpl_plan_id == plan_id
        ).all()
        
        return requests
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching service requests: {str(e)}"
        )

# ============ RENEWAL REQUEST ENDPOINTS ============
@app.post("/api/amc-plans/{plan_id}/renewal-requests", response_model=schemas.RenewalRequestResponse, status_code=status.HTTP_201_CREATED)
async def create_renewal_request(
    plan_id: int,
    renewal_data: schemas.RenewalRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Create a renewal request for an AMC plan (requires admin approval)"""
    try:
        # Check if plan exists and belongs to user
        plan = db.query(AMCPlan).filter(
            (AMCPlan.id == plan_id) & (AMCPlan.user_id == current_user.id)
        ).first()
        
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="AMC plan not found"
            )
        
        # Define renewal prices
        renewal_prices = {
            "basic": 1499,
            "medium": 2499,
            "premium": 3999
        }
        
        renewal_price = renewal_prices.get(renewal_data.renewal_type, 2499)
        
        renewal_request = models.RenewalRequest(
            amc_plan_id=plan_id,
            renewal_type=renewal_data.renewal_type,
            status="pending",
            renewal_price=renewal_price
        )
        
        db.add(renewal_request)
        db.commit()
        db.refresh(renewal_request)
        return renewal_request
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating renewal request: {str(e)}"
        )

@app.get("/api/amc-plans/renewal-requests", response_model=List[schemas.RenewalRequestResponse])
async def get_user_renewal_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Get all renewal requests for current user"""
    try:
        renewal_requests = db.query(models.RenewalRequest).join(
            AMCPlan, models.RenewalRequest.amc_plan_id == AMCPlan.id
        ).filter(AMCPlan.user_id == current_user.id).all()
        
        return renewal_requests
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching renewal requests: {str(e)}"
        )

@app.get("/api/admin/renewal-requests/pending", response_model=List[schemas.RenewalRequestResponse])
async def get_pending_renewal_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Admin only - Get all pending renewal requests"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can view pending renewal requests"
        )
    
    try:
        pending_requests = db.query(models.RenewalRequest).filter(
            models.RenewalRequest.status == "pending"
        ).all()
        
        return pending_requests
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching pending renewal requests: {str(e)}"
        )

@app.put("/api/admin/renewal-requests/{request_id}/approve", response_model=schemas.RenewalRequestResponse)
async def approve_renewal_request(
    request_id: int,
    approval_data: schemas.RenewalApprovalRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Admin only - Approve a renewal request"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can approve renewal requests"
        )
    
    try:
        renewal_request = db.query(models.RenewalRequest).filter(
            models.RenewalRequest.id == request_id
        ).first()
        
        if not renewal_request:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Renewal request not found"
            )
        
        # Update renewal request
        renewal_request.status = "approved"
        renewal_request.approved_by = current_user.id
        renewal_request.approval_notes = approval_data.approval_notes
        renewal_request.approved_date = datetime.utcnow()
        
        # Update the AMC plan's expiry date
        plan = db.query(AMCPlan).filter(
            AMCPlan.id == renewal_request.amc_plan_id
        ).first()
        
        if plan:
            # Extend expiry date by 1 year
            current_expiry = plan.expiry_date
            plan.expiry_date = current_expiry + timedelta(days=365)
            plan.status = "Active"
        
        db.commit()
        db.refresh(renewal_request)
        return renewal_request
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error approving renewal request: {str(e)}"
        )

@app.put("/api/admin/renewal-requests/{request_id}/reject", response_model=schemas.RenewalRequestResponse)
async def reject_renewal_request(
    request_id: int,
    rejection_data: schemas.RenewalApprovalRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(AuthService.get_current_user)
):
    """Admin only - Reject a renewal request"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can reject renewal requests"
        )
    
    try:
        renewal_request = db.query(models.RenewalRequest).filter(
            models.RenewalRequest.id == request_id
        ).first()
        
        if not renewal_request:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Renewal request not found"
            )
        
        renewal_request.status = "rejected"
        renewal_request.approved_by = current_user.id
        renewal_request.approval_notes = rejection_data.approval_notes
        
        db.commit()
        db.refresh(renewal_request)
        return renewal_request
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error rejecting renewal request: {str(e)}"
        )

# ============ APPROVAL ENDPOINTS ============
# Admin endpoints to approve/reject AMC plans
@app.get("/api/admin/amc-plans/pending", response_model=List[schemas.AMCPlanResponse])
async def get_pending_amc_plans(current_user: models.User = Depends(AuthService.get_current_user), db: Session = Depends(get_db)):
    """Admin only - Get all pending AMC plan approvals"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can view pending approvals"
        )
    try:
        pending_plans = db.query(models.AMCPlan).filter(
            models.AMCPlan.approval_status == "pending"
        ).all()
        return pending_plans
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching pending AMC plans: {str(e)}"
        )

@app.get("/api/admin/amc-plans/approved", response_model=List[schemas.AMCPlanResponse])
async def get_approved_amc_plans(current_user: models.User = Depends(AuthService.get_current_user), db: Session = Depends(get_db)):
    """Admin only - Get all approved AMC plans"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can view approvals"
        )
    try:
        approved_plans = db.query(models.AMCPlan).filter(
            models.AMCPlan.approval_status == "approved"
        ).all()
        return approved_plans
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching approved AMC plans: {str(e)}"
        )

@app.get("/api/admin/amc-plans/rejected", response_model=List[schemas.AMCPlanResponse])
async def get_rejected_amc_plans(current_user: models.User = Depends(AuthService.get_current_user), db: Session = Depends(get_db)):
    """Admin only - Get all rejected AMC plans"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can view approvals"
        )
    try:
        rejected_plans = db.query(models.AMCPlan).filter(
            models.AMCPlan.approval_status == "rejected"
        ).all()
        return rejected_plans
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching rejected AMC plans: {str(e)}"
        )

@app.get("/api/admin/mpl-plans/pending", response_model=List[schemas.MPLPlanResponse])
async def get_pending_mpl_plans(current_user: models.User = Depends(AuthService.get_current_user), db: Session = Depends(get_db)):
    """Admin only - Get all pending MPL plan approvals"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can view pending approvals"
        )
    try:
        pending_plans = db.query(models.MPLPlan).filter(
            models.MPLPlan.approval_status == "pending"
        ).all()
        return pending_plans
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching pending MPL plans: {str(e)}"
        )

@app.get("/api/admin/mpl-plans/approved", response_model=List[schemas.MPLPlanResponse])
async def get_approved_mpl_plans(current_user: models.User = Depends(AuthService.get_current_user), db: Session = Depends(get_db)):
    """Admin only - Get all approved MPL plans"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can view approvals"
        )
    try:
        approved_plans = db.query(models.MPLPlan).filter(
            models.MPLPlan.approval_status == "approved"
        ).all()
        return approved_plans
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching approved MPL plans: {str(e)}"
        )

@app.get("/api/admin/mpl-plans/rejected", response_model=List[schemas.MPLPlanResponse])
async def get_rejected_mpl_plans(current_user: models.User = Depends(AuthService.get_current_user), db: Session = Depends(get_db)):
    """Admin only - Get all rejected MPL plans"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can view approvals"
        )
    try:
        rejected_plans = db.query(models.MPLPlan).filter(
            models.MPLPlan.approval_status == "rejected"
        ).all()
        return rejected_plans
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching rejected MPL plans: {str(e)}"
        )

# ============ AMC SERVICE REQUESTS - ADMIN ============
@app.get("/api/admin/amc-service-requests/pending", response_model=List[schemas.ServiceRequestResponse])
async def get_pending_amc_service_requests(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(AuthService.get_current_user)
):
    """Admin only - Get all pending AMC service requests"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can view pending service requests"
        )
    try:
        requests = db.query(models.ServiceRequest).filter(
            models.ServiceRequest.status == "pending"
        ).all()
        return requests
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching pending AMC service requests: {str(e)}"
        )

@app.put("/api/admin/amc-service-requests/{request_id}/approve", response_model=schemas.ServiceRequestResponse)
async def approve_amc_service_request(
    request_id: int,
    approval_data: dict,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(AuthService.get_current_user)
):
    """Admin only - Approve AMC service request"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can approve service requests"
        )
    try:
        service_request = db.query(models.ServiceRequest).filter(
            models.ServiceRequest.id == request_id
        ).first()
        
        if not service_request:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Service request not found"
            )
        
        service_request.status = "approved"
        service_request.updated_at = datetime.utcnow()
        
        db.commit()
        db.refresh(service_request)
        return service_request
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error approving service request: {str(e)}"
        )

@app.put("/api/admin/amc-service-requests/{request_id}/reject", response_model=schemas.ServiceRequestResponse)
async def reject_amc_service_request(
    request_id: int,
    rejection_data: dict,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(AuthService.get_current_user)
):
    """Admin only - Reject AMC service request"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can reject service requests"
        )
    try:
        service_request = db.query(models.ServiceRequest).filter(
            models.ServiceRequest.id == request_id
        ).first()
        
        if not service_request:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Service request not found"
            )
        
        service_request.status = "rejected"
        service_request.updated_at = datetime.utcnow()
        
        db.commit()
        db.refresh(service_request)
        return service_request
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error rejecting service request: {str(e)}"
        )

# ============ MPL SERVICE REQUESTS - ADMIN ============
@app.get("/api/admin/mpl-service-requests/pending", response_model=List[schemas.MPLServiceRequestResponse])
async def get_pending_mpl_service_requests(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(AuthService.get_current_user)
):
    """Admin only - Get all pending MPL service requests"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can view pending service requests"
        )
    try:
        requests = db.query(models.MPLServiceRequest).filter(
            models.MPLServiceRequest.status == "pending"
        ).all()
        return requests
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching pending service requests: {str(e)}"
        )

@app.put("/api/admin/mpl-service-requests/{request_id}/complete", response_model=schemas.MPLServiceRequestResponse)
async def complete_mpl_service_request(
    request_id: int,
    completion_data: dict,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(AuthService.get_current_user)
):
    """Admin only - Mark service request as completed"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can complete service requests"
        )
    try:
        service_request = db.query(models.MPLServiceRequest).filter(
            models.MPLServiceRequest.id == request_id
        ).first()
        
        if not service_request:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Service request not found"
            )
        
        service_request.status = "completed"
        service_request.completed_date = datetime.utcnow()
        service_request.technician_name = completion_data.get("technician_name")
        service_request.technician_phone = completion_data.get("technician_phone")
        service_request.cost = completion_data.get("cost", 0)
        service_request.notes = completion_data.get("notes")
        service_request.updated_at = datetime.utcnow()
        
        db.commit()
        db.refresh(service_request)
        return service_request
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error completing service request: {str(e)}"
        )

@app.put("/api/admin/amc-plans/{plan_id}/approve", response_model=schemas.AMCPlanResponse)
async def approve_amc_plan(plan_id: int, request: schemas.ApprovalRequest, current_user: models.User = Depends(AuthService.get_current_user), db: Session = Depends(get_db)):
    """Admin only - Approve or reject AMC plan"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can approve plans"
        )
    try:
        plan = db.query(models.AMCPlan).filter(models.AMCPlan.id == plan_id).first()
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="AMC plan not found"
            )
        
        plan.approval_status = request.approval_status
        plan.approved_by = current_user.id
        plan.approval_notes = request.approval_notes
        plan.updated_at = datetime.utcnow()
        
        db.commit()
        db.refresh(plan)
        return plan
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error approving AMC plan: {str(e)}"
        )

@app.put("/api/admin/mpl-plans/{plan_id}/approve", response_model=schemas.MPLPlanResponse)
async def approve_mpl_plan(plan_id: int, request: schemas.ApprovalRequest, current_user: models.User = Depends(AuthService.get_current_user), db: Session = Depends(get_db)):
    """Admin only - Approve or reject MPL plan"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can approve plans"
        )
    try:
        plan = db.query(models.MPLPlan).filter(models.MPLPlan.id == plan_id).first()
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="MPL plan not found"
            )
        
        plan.approval_status = request.approval_status
        plan.approved_by = current_user.id
        plan.approval_notes = request.approval_notes
        plan.updated_at = datetime.utcnow()
        
        db.commit()
        db.refresh(plan)
        return plan
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error approving MPL plan: {str(e)}"
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

