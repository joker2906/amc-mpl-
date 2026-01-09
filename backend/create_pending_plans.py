"""
Create a test pending plan for admin approval testing
"""
from database import SessionLocal
from models import AMCPlan, User
from datetime import datetime, timedelta
from auth import AuthService

db = SessionLocal()

try:
    # Get the regular user
    user = db.query(User).filter(User.username == "testuser").first()
    if not user:
        print("User 'testuser' not found!")
        exit(1)

    # Create a pending AMC plan
    pending_plan = AMCPlan(
        user_id=user.id,
        name="Refrigerator",
        category="Appliance",
        model="Double Door 500L",
        serial_no="RF123456789",
        purchase_date=datetime.now() - timedelta(days=30),
        expiry_date=datetime.now() + timedelta(days=365),
        coverage="Comprehensive",
        savings=6000.0,
        status="Active",
        approval_status="pending",
        total_visits=2,
        used_visits=0
    )
    db.add(pending_plan)
    db.commit()
    db.refresh(pending_plan)
    print(f"✓ Created pending AMC plan: {pending_plan.name} (ID: {pending_plan.id})")
    print(f"  Status: {pending_plan.approval_status}")

    # Create a pending MPL plan
    from models import MPLPlan
    pending_mpl = MPLPlan(
        user_id=user.id,
        name="Laptop Protection",
        product_type="Computer",
        coverage_type="Accidental & Theft",
        premium=999.0,
        start_date=datetime.now(),
        end_date=datetime.now() + timedelta(days=365),
        status="Active",
        approval_status="pending",
        description="Complete protection for your laptop"
    )
    db.add(pending_mpl)
    db.commit()
    db.refresh(pending_mpl)
    print(f"✓ Created pending MPL plan: {pending_mpl.name} (ID: {pending_mpl.id})")
    print(f"  Status: {pending_mpl.approval_status}")

except Exception as e:
    print(f"✗ Error: {str(e)}")
    db.rollback()
finally:
    db.close()
