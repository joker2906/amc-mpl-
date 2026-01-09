#!/usr/bin/env python
import sys
import traceback

print("Testing imports...")

try:
    print("Importing models...")
    import models
    print("✓ models imported successfully")
except Exception as e:
    print(f"✗ Error importing models: {e}")
    traceback.print_exc()

try:
    print("Importing schemas...")
    import schemas
    print("✓ schemas imported successfully")
except Exception as e:
    print(f"✗ Error importing schemas: {e}")
    traceback.print_exc()

try:
    print("Importing database...")
    import database
    print("✓ database imported successfully")
except Exception as e:
    print(f"✗ Error importing database: {e}")
    traceback.print_exc()

try:
    print("Importing auth...")
    import auth
    print("✓ auth imported successfully")
except Exception as e:
    print(f"✗ Error importing auth: {e}")
    traceback.print_exc()

try:
    print("Importing main...")
    import main
    print("✓ main imported successfully")
except Exception as e:
    print(f"✗ Error importing main: {e}")
    traceback.print_exc()

print("\nDone!")
