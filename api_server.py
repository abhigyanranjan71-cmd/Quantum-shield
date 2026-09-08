"""
api_server.py
QuantumShield Intelligence API Backend.
FastAPI server serving the complete AI/ML risk intelligence layer on port 3001.
"""
import os
import sys
from datetime import datetime, timezone
from typing import Dict, Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Ensure project root is in sys.path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from app.database import init_db
from app.routes import (
    assets_router,
    dashboard_router,
    scan_router,
    risk_router,
    hndl_router,
    pqc_router,
    recommendations_router,
    reports_router,
    settings_router,
    dataset_router
)
from app.services.scan_service import get_risk_predictor, get_sensitivity_classifier
from scripts.seed_demo_data import seed

app = FastAPI(
    title="QuantumShield Intelligence API",
    description="AI-powered Cryptographic Risk Intelligence & Post-Quantum Readiness Platform",
    version="2.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount all feature routes
app.include_router(assets_router)
app.include_router(dashboard_router)
app.include_router(scan_router)
app.include_router(risk_router)
app.include_router(hndl_router)
app.include_router(pqc_router)
app.include_router(recommendations_router)
app.include_router(reports_router)
app.include_router(settings_router)
app.include_router(dataset_router)

# Auth schemas for compatibility
class LoginRequest(BaseModel):
    email: str
    password: str

@app.on_event("startup")
def on_startup():
    """Initializes DB, auto-seeds demo assets if empty, and warms up ML models."""
    init_db()
    # Preload ML models
    try:
        get_risk_predictor()
        get_sensitivity_classifier()
    except Exception as e:
        print(f"Note on ML model warmup: {e}")
    # Auto-seed database from novabank_demo.csv if no assets present
    try:
        from sqlmodel import Session, select
        from app.database import engine
        from app.models import Asset
        with Session(engine) as session:
            count = len(session.exec(select(Asset)).all())
            if count == 0:
                print("Database is empty. Seeding initial demo inventory...")
                seed()
    except Exception as e:
        print(f"Database check/seed note: {e}")

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "QuantumShield Python Intelligence API",
        "version": "2.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "ml_models_loaded": {
            "risk_predictor": get_risk_predictor().is_loaded(),
            "sensitivity_classifier": get_sensitivity_classifier().model is not None
        }
    }

@app.post("/api/auth/login")
def auth_login(req: LoginRequest):
    if req.email == "admin@quantumshield.demo" and req.password == "password123":
        return {
            "success": True,
            "data": {
                "token": "demo-jwt-token-quantumshield-2026",
                "user": {
                    "id": "user-demo-admin",
                    "email": req.email,
                    "name": "Alex Chen",
                    "role": "ADMIN",
                    "organization": {
                        "id": "org-acme-corp",
                        "name": "Acme Global Financial Technologies",
                        "industry": "Financial Services"
                    }
                }
            }
        }
    raise HTTPException(status_code=401, detail="Invalid email or password")

@app.get("/api/auth/me")
def auth_me():
    return {
        "success": True,
        "data": {
            "id": "user-demo-admin",
            "email": "admin@quantumshield.demo",
            "name": "Alex Chen",
            "role": "ADMIN",
            "organization": {
                "id": "org-acme-corp",
                "name": "Acme Global Financial Technologies",
                "industry": "Financial Services"
            }
        }
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 3001))
    uvicorn.run(app, host="127.0.0.1", port=port)
