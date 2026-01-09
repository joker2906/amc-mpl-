"""
Script to add 3 sample MPL products to the database
"""
from database import SessionLocal
from models import MPLPlan, User
from datetime import datetime, timedelta

def add_mpl_products():
    db = SessionLocal()
    try:
        # Get or create a test user
        user = db.query(User).filter(User.username == "testuser").first()
        if not user:
            print("Creating test user...")
            from auth import AuthService
            hashed_password = AuthService.hash_password("password123")
            user = User(
                username="testuser",
                email="testuser@example.com",
                full_name="Test User",
                hashed_password=hashed_password,
                role="user"
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            print(f"✓ Test user created with ID: {user.id}")
        
        # Create 3 MPL products
        mpl_products = [
            {
                "name": "Home Protection Plan",
                "product_type": "Home Appliances",
                "coverage_type": "Comprehensive",
                "premium": 2500.00,
                "start_date": datetime.utcnow(),
                "end_date": datetime.utcnow() + timedelta(days=365),
                "status": "Active",
                "approval_status": "pending",
                "description": "Covers all major home appliances including washing machine, refrigerator, microwave, and dishwasher"
            },
            {
                "name": "Electronics Extended Warranty",
                "product_type": "Electronics",
                "coverage_type": "Extended Coverage",
                "premium": 3500.00,
                "start_date": datetime.utcnow(),
                "end_date": datetime.utcnow() + timedelta(days=730),
                "status": "Active",
                "approval_status": "pending",
                "description": "Extended warranty coverage for televisions, laptops, and mobile devices with accidental damage protection"
            },
            {
                "name": "Vehicle Care Plus",
                "product_type": "Vehicles",
                "coverage_type": "Premium",
                "premium": 5000.00,
                "start_date": datetime.utcnow(),
                "end_date": datetime.utcnow() + timedelta(days=730),
                "status": "Active",
                "approval_status": "pending",
                "description": "Comprehensive vehicle coverage including regular maintenance, repairs, and roadside assistance"
            }
        ]
        
        print(f"\nAdding 3 MPL products for user: {user.username}...")
        
        for i, product_data in enumerate(mpl_products, 1):
            product = MPLPlan(
                user_id=user.id,
                **product_data
            )
            db.add(product)
            print(f"  {i}. {product_data['name']} - ₹{product_data['premium']}")
        
        db.commit()
        print(f"\n✓ Successfully added 3 MPL products to the database!")
        print(f"\nProducts are pending admin approval. Log in as admin to approve them.")
        
    except Exception as e:
        db.rollback()
        print(f"Error adding MPL products: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    add_mpl_products()
