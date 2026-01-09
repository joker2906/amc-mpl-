"""
Database initialization script
Run this to create tables and seed initial data
"""
from database import engine, SessionLocal
import models
from auth import AuthService
from datetime import datetime, timedelta

def init_db():
    """Create all tables"""
    models.Base.metadata.create_all(bind=engine)
    print("✓ Database tables created successfully")

def seed_test_data():
    """Add test admin and regular users with sample data"""
    db = SessionLocal()
    
    try:
        # Check if test users already exist
        existing_admin = db.query(models.User).filter(
            models.User.username == "admin"
        ).first()
        
        if existing_admin:
            print("✓ Test users already exist, skipping seed")
            return
        
        # Create admin user
        admin_user = models.User(
            username="admin",
            email="admin@example.com",
            full_name="Admin User",
            role="admin",
            hashed_password=AuthService.hash_password("Admin@123"),
            is_active=True
        )
        db.add(admin_user)
        db.commit()
        db.refresh(admin_user)
        print(f"✓ Admin user created (ID: {admin_user.id})")
        
        # Create regular user
        regular_user = models.User(
            username="testuser",
            email="test@example.com",
            full_name="Test User",
            role="user",
            hashed_password=AuthService.hash_password("Test@123"),
            is_active=True
        )
        db.add(regular_user)
        db.commit()
        db.refresh(regular_user)
        print(f"✓ Test user created (ID: {regular_user.id})")
        
        # Create sample AMC plan for regular user
        sample_amc = models.AMCPlan(
            user_id=regular_user.id,
            name="AC Unit",
            category="Cooling",
            model="Split AC 1.5 Ton",
            serial_no="AC789456123",
            purchase_date=datetime(2024, 1, 15),
            expiry_date=datetime(2025, 1, 14),
            coverage="Full Maintenance",
            savings=8000.0,
            status="Active",
            approval_status="approved",
            approved_by=admin_user.id,
            total_visits=3,
            used_visits=1
        )
        db.add(sample_amc)
        db.commit()
        db.refresh(sample_amc)
        print(f"✓ Sample AMC plan created (ID: {sample_amc.id})")
        
        # Create sample MPL plan for regular user
        sample_mpl = models.MPLPlan(
            user_id=regular_user.id,
            name="Mobile Protection Plan",
            product_type="Smartphone",
            coverage_type="Accidental Damage",
            premium=499.0,
            start_date=datetime(2024, 1, 1),
            end_date=datetime(2025, 1, 1),
            status="Active",
            approval_status="approved",
            approved_by=admin_user.id,
            description="Complete protection for your smartphone"
        )
        db.add(sample_mpl)
        db.commit()
        db.refresh(sample_mpl)
        print(f"✓ Sample MPL plan created (ID: {sample_mpl.id})")
        
        # Create sample service request
        sample_request = models.ServiceRequest(
            amc_plan_id=sample_amc.id,
            issue_description="AC not cooling properly",
            status="completed",
            technician_name="Rajesh Kumar",
            technician_phone="+91 98765 43210",
            scheduled_date=datetime(2024, 11, 21),
            completed_date=datetime(2024, 11, 21),
            cost=0.0,
            parts_used="Gas Refill, Filter Cleaning"
        )
        db.add(sample_request)
        db.commit()
        db.refresh(sample_request)
        print(f"✓ Sample service request created (ID: {sample_request.id})")
        
        print("\n✓ Database seeded successfully!")
        print(f"\nTest credentials:")
        print(f"\n  ADMIN:")
        print(f"    Username: admin")
        print(f"    Password: Admin@123")
        print(f"    Role: admin")
        print(f"\n  REGULAR USER:")
        print(f"    Username: testuser")
        print(f"    Password: Test@123")
        print(f"    Role: user")
        
    except Exception as e:
        db.rollback()
        print(f"✗ Error seeding database: {str(e)}")
    finally:
        db.close()

if __name__ == "__main__":
    print("Initializing database...")
    init_db()
    print("\nSeeding test data...")
    seed_test_data()
