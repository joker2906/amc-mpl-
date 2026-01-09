#!/usr/bin/env python
import os
import sys

# Change to backend directory
os.chdir(r'g:\react\backend')
sys.path.insert(0, r'g:\react\backend')

# Import uvicorn and run
import uvicorn

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
