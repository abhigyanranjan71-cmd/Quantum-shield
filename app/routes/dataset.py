"""
routes/dataset.py
Dataset management, company preset switching, and custom CSV import endpoints.
"""
from typing import Optional
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from pydantic import BaseModel
from sqlmodel import Session

from app.database import get_session
from app.services.dataset_service import (
    list_available_datasets,
    switch_to_preset,
    seed_from_csv_text
)

router = APIRouter(prefix="/api/datasets", tags=["Datasets"])

class SwitchDatasetRequest(BaseModel):
    preset_id: str

class CustomDatasetRequest(BaseModel):
    csv_content: str
    organization_name: Optional[str] = "Custom Enterprise Organization"
    industry: Optional[str] = "Technology & Cloud Services"

@router.get("")
def get_datasets(session: Session = Depends(get_session)):
    data = list_available_datasets(session)
    return {"success": True, "data": data}

@router.post("/switch")
def switch_dataset_endpoint(req: SwitchDatasetRequest, session: Session = Depends(get_session)):
    try:
        result = switch_to_preset(req.preset_id, session)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/upload")
async def upload_csv_dataset(
    file: UploadFile = File(...),
    organization_name: str = Form("Custom Enterprise Organization"),
    industry: str = Form("Technology & Cloud Services"),
    session: Session = Depends(get_session)
):
    try:
        content_bytes = await file.read()
        csv_text = content_bytes.decode("utf-8-sig")
        result = seed_from_csv_text(
            csv_text=csv_text,
            organization_name=organization_name,
            industry=industry,
            session=session
        )
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
