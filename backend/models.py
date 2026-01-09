from sqlalchemy import Column, Integer, String, DateTime, Float, Boolean, ForeignKey, Text, Enum as SQLEnum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from database import Base

class UserRole(str, enum.Enum):
    admin = "admin"
    user = "user"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    full_name = Column(String, nullable=True)
    role = Column(String, default="user")  # admin or user
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    amc_plans = relationship("AMCPlan", back_populates="user", cascade="all, delete-orphan")
    mpl_plans = relationship("MPLPlan", back_populates="user", cascade="all, delete-orphan")

class AMCPlan(Base):
    __tablename__ = "amc_plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, index=True)
    category = Column(String)
    model = Column(String)
    serial_no = Column(String, unique=True, index=True)
    purchase_date = Column(DateTime)
    expiry_date = Column(DateTime)
    coverage = Column(String)
    savings = Column(Float, default=0)
    status = Column(String, default="Active")
    approval_status = Column(String, default="pending")  # pending, approved, rejected
    approved_by = Column(Integer, nullable=True)  # Store admin user ID only
    approval_notes = Column(Text, nullable=True)
    total_visits = Column(Integer, default=3)
    used_visits = Column(Integer, default=0)
    image_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="amc_plans")
    service_requests = relationship("ServiceRequest", back_populates="amc_plan", cascade="all, delete-orphan")

class MPLPlan(Base):
    __tablename__ = "mpl_plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, index=True)
    product_type = Column(String)
    coverage_type = Column(String)
    premium = Column(Float)
    start_date = Column(DateTime)
    end_date = Column(DateTime)
    status = Column(String, default="Active")
    approval_status = Column(String, default="pending")  # pending, approved, rejected
    approved_by = Column(Integer, nullable=True)  # Store admin user ID only
    approval_notes = Column(Text, nullable=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="mpl_plans")

class ServiceRequestStatus(str, enum.Enum):
    pending = "pending"
    assigned = "assigned"
    in_progress = "in_progress"
    completed = "completed"
    cancelled = "cancelled"

class ServiceRequest(Base):
    __tablename__ = "service_requests"

    id = Column(Integer, primary_key=True, index=True)
    amc_plan_id = Column(Integer, ForeignKey("amc_plans.id"), nullable=False)
    issue_description = Column(String)
    status = Column(String, default="pending")
    technician_name = Column(String, nullable=True)
    technician_phone = Column(String, nullable=True)
    scheduled_date = Column(DateTime, nullable=True)
    completed_date = Column(DateTime, nullable=True)
    cost = Column(Float, default=0)
    parts_used = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    amc_plan = relationship("AMCPlan", back_populates="service_requests")

class MPLServiceRequest(Base):
    __tablename__ = "mpl_service_requests"

    id = Column(Integer, primary_key=True, index=True)
    mpl_plan_id = Column(Integer, ForeignKey("mpl_plans.id"), nullable=False)
    service_type = Column(String)  # repair, maintenance, inspection
    issue_description = Column(String)
    preferred_date = Column(DateTime, nullable=True)
    status = Column(String, default="pending")
    technician_name = Column(String, nullable=True)
    technician_phone = Column(String, nullable=True)
    completed_date = Column(DateTime, nullable=True)
    cost = Column(Float, default=0)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    mpl_plan = relationship("MPLPlan")

class RenewalRequest(Base):
    __tablename__ = "renewal_requests"

    id = Column(Integer, primary_key=True, index=True)
    amc_plan_id = Column(Integer, ForeignKey("amc_plans.id"), nullable=False)
    renewal_type = Column(String)  # basic, medium, premium
    status = Column(String, default="pending")  # pending, approved, rejected
    approved_by = Column(Integer, nullable=True)  # Admin user ID
    approval_notes = Column(Text, nullable=True)
    renewal_price = Column(Float, default=0)
    requested_date = Column(DateTime, default=datetime.utcnow)
    approved_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    amc_plan = relationship("AMCPlan")
