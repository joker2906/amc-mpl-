"""
Script to delete all AMC and MPL plans from the database
"""
from database import SessionLocal
from models import AMCPlan, MPLPlan, ServiceRequest, MPLServiceRequest, RenewalRequest
from sqlalchemy import text

def delete_all_plans():
    db = SessionLocal()
    try:
        # Count before deletion
        amc_count = db.query(AMCPlan).count()
        mpl_count = db.query(MPLPlan).count()
        service_count = db.query(ServiceRequest).count()
        mpl_service_count = db.query(MPLServiceRequest).count()
        renewal_count = db.query(RenewalRequest).count()
        
        print(f"Deleting {amc_count} AMC plans, {mpl_count} MPL plans...")
        print(f"Also deleting {service_count} service requests, {mpl_service_count} MPL service requests, {renewal_count} renewals...")
        
        # Delete service requests first
        db.query(ServiceRequest).delete()
        db.commit()
        print(f"✓ Deleted {service_count} service requests")
        
        # Delete MPL service requests
        db.query(MPLServiceRequest).delete()
        db.commit()
        print(f"✓ Deleted {mpl_service_count} MPL service requests")
        
        # Delete renewal requests
        db.query(RenewalRequest).delete()
        db.commit()
        print(f"✓ Deleted {renewal_count} renewal requests")
        
        # Delete all AMC plans
        db.query(AMCPlan).delete()
        db.commit()
        print(f"✓ Deleted {amc_count} AMC plans")
        
        # Delete all MPL plans
        db.query(MPLPlan).delete()
        db.commit()
        print(f"✓ Deleted {mpl_count} MPL plans")
        
        print("\n✓ All plans and related data deleted successfully!")
        print("You can now create new plans directly from the app.")
        
    except Exception as e:
        db.rollback()
        print(f"Error deleting plans: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    delete_all_plans()
