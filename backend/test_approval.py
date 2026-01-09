"""
Test the approval endpoint
"""
import requests
import json
from database import SessionLocal
from models import User
from auth import AuthService
from datetime import datetime, timedelta

# Get admin user and create a token
db = SessionLocal()
admin = db.query(User).filter(User.username == "admin").first()
db.close()

if not admin:
    print("Admin user not found!")
    exit(1)

# Create a test token for admin
access_token = AuthService.create_access_token(
    data={"sub": admin.username},
    expires_delta=timedelta(hours=1)
)

print(f"Admin token created: {access_token[:20]}...")

# Test approving an AMC plan
headers = {
    "Authorization": f"Bearer {access_token}",
    "Content-Type": "application/json"
}

approval_data = {
    "approval_status": "approved",
    "approval_notes": "Test approval - looks good!"
}

url = "http://localhost:8000/api/admin/amc-plans/3/approve"
print(f"\nTesting endpoint: {url}")
print(f"Data: {json.dumps(approval_data, indent=2)}")

try:
    response = requests.put(url, json=approval_data, headers=headers)
    print(f"Status Code: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
except Exception as e:
    print(f"Error: {str(e)}")
