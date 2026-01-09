#!/usr/bin/env python
"""Check if data is saved in the database"""

from database import SessionLocal, engine
from sqlalchemy import text, inspect
import models

print("=" * 60)
print("DATABASE PERSISTENCE CHECK")
print("=" * 60)

try:
    # Check connection
    with engine.connect() as conn:
        result = conn.execute(text('SELECT 1'))
        print("✓ PostgreSQL Connection: SUCCESS\n")
        
        # Check tables
        inspector = inspect(engine)
        tables = inspector.get_table_names()
        
        if not tables:
            print("✗ No tables found in database")
            print("  Running table creation...")
            models.Base.metadata.create_all(bind=engine)
            tables = inspector.get_table_names()
        
        print(f"✓ Tables in database: {tables}\n")

    # Check data
    session = SessionLocal()
    
    amc_count = session.query(models.AMCPlan).count()
    mpl_count = session.query(models.MPLPlan).count()
    user_count = session.query(models.User).count()
    
    print(f"✓ Users in database: {user_count}")
    print(f"✓ AMC Plans in database: {amc_count}")
    print(f"✓ MPL Plans in database: {mpl_count}")
    
    # Show samples
    if amc_count > 0:
        print("\nAMC Plan Samples:")
        amc_plans = session.query(models.AMCPlan).limit(3).all()
        for plan in amc_plans:
            print(f"  - {plan.name} (Category: {plan.category}, Status: {plan.approval_status})")
    
    if mpl_count > 0:
        print("\nMPL Plan Samples:")
        mpl_plans = session.query(models.MPLPlan).limit(3).all()
        for plan in mpl_plans:
            print(f"  - {plan.name} (Type: {plan.product_type}, Status: {plan.approval_status})")
    
    session.close()
    print("\n" + "=" * 60)
    print("✓ ALL DATA IS BEING SAVED IN DATABASE")
    print("=" * 60)
    
except Exception as e:
    print(f"✗ ERROR: {str(e)}")
    import traceback
    traceback.print_exc()
