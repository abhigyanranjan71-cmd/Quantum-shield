"""
dataset_service.py
Multi-organization dataset switcher and custom CSV dataset uploader.
Allows switching between enterprise company presets (NovaBank, HealthSync, AeroDefense)
and uploading custom organizational Cryptographic Bill of Materials (CBOM) CSVs.
"""
import io
import csv
from pathlib import Path
from typing import Dict, Any, List, Optional
from sqlmodel import Session, select

from app.database import engine, init_db
from app.models import Asset, AssetDependency, Settings, ScanHistory
from app.risk_engine import AssetInput, compute_risk_score, evidence_ledger
from scripts.seed_demo_data import build_name_to_id_map, _resolve_dependency_ids

DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"

PRESETS = {
    "novabank": {
        "id": "novabank",
        "name": "NovaBank Global Financial",
        "industry": "Financial Services & Banking",
        "filename": "novabank_demo.csv",
        "description": "12 Core banking assets (Customer financial ledger, payment APIs, ATM gateways, payroll vaults).",
        "badge": "Banking / PCI-DSS"
    },
    "healthsync": {
        "id": "healthsync",
        "name": "HealthSync Healthcare System",
        "industry": "Healthcare & Medical Infrastructure",
        "filename": "healthsync_demo.csv",
        "description": "12 Hospital assets (Electronic Health Records, ICU telemetry, PACS imaging, prescription signing).",
        "badge": "Healthcare / HIPAA"
    },
    "aerodefense": {
        "id": "aerodefense",
        "name": "AeroDefense Mission Systems",
        "industry": "Aerospace, Defense & Government",
        "filename": "aerodefense_demo.csv",
        "description": "12 High-security defense assets (Satellite uplinks, tactical UAV video, nuclear propulsion blueprints, NATO bridges).",
        "badge": "Defense / ITAR"
    }
}

def list_available_datasets(session: Optional[Session] = None) -> Dict[str, Any]:
    """Lists all preset company datasets and identifies the currently active organization."""
    owns_session = session is None
    if owns_session:
        session = Session(engine)

    try:
        settings = session.exec(select(Settings).where(Settings.id == 1)).first()
        org_name = settings.organization_name if settings else "NovaBank Global Financial"
        
        current_id = "novabank"
        for k, v in PRESETS.items():
            if v["name"].lower() in org_name.lower() or org_name.lower() in v["name"].lower():
                current_id = k
                break

        return {
            "active_dataset": current_id,
            "active_organization": org_name,
            "presets": list(PRESETS.values())
        }
    finally:
        if owns_session:
            session.close()

def switch_to_preset(preset_key: str, session: Optional[Session] = None) -> Dict[str, Any]:
    """Switches the active SQLite database inventory to the specified company preset."""
    if preset_key not in PRESETS:
        raise ValueError(f"Unknown preset '{preset_key}'. Choose from: {list(PRESETS.keys())}")

    preset = PRESETS[preset_key]
    csv_path = DATA_DIR / preset["filename"]
    if not csv_path.exists():
        raise FileNotFoundError(f"Dataset CSV file not found: {csv_path}")

    # Load and seed the CSV
    with open(csv_path, newline="", encoding="utf-8") as f:
        csv_text = f.read()

    result = seed_from_csv_text(
        csv_text=csv_text,
        organization_name=preset["name"],
        industry=preset["industry"],
        session=session
    )
    result["preset_id"] = preset_key
    return result

def seed_from_csv_text(csv_text: str, organization_name: str = "Custom Enterprise Organization", industry: str = "Technology", session: Optional[Session] = None) -> Dict[str, Any]:
    """
    Parses a CSV string, recalculates deterministic risk scores & PQC advice for all rows,
    and replaces the active Asset & AssetDependency tables in SQLite.
    """
    init_db()
    owns_session = session is None
    if owns_session:
        session = Session(engine)

    try:
        reader = csv.DictReader(io.StringIO(csv_text.strip()))
        rows = list(reader)
        if not rows:
            raise ValueError("Uploaded CSV is empty or has invalid formatting.")

        required_cols = {"asset_id", "asset_name", "algorithm", "sensitivity", "confidentiality_years", "exposure"}
        missing = required_cols - set(rows[0].keys())
        if missing:
            raise ValueError(f"CSV is missing required headers: {', '.join(missing)}")

        name_to_id = {row["asset_name"]: row["asset_id"] for row in rows}

        # Clear existing assets and dependencies
        for edge in session.exec(select(AssetDependency)).all():
            session.delete(edge)
        for asset in session.exec(select(Asset)).all():
            session.delete(asset)
        session.commit()

        # Seed new assets
        for row in rows:
            dep_names_raw = row.get("dependencies", "")
            dep_ids = []
            if dep_names_raw and dep_names_raw.strip():
                for d in dep_names_raw.split("|"):
                    d_clean = d.strip()
                    if d_clean:
                        # Try to resolve to asset_id or use name
                        dep_id = name_to_id.get(d_clean, d_clean)
                        dep_ids.append(dep_id)

            key_size = None
            if row.get("key_size"):
                try:
                    key_size = int(row["key_size"])
                except (ValueError, TypeError):
                    key_size = None

            conf_years = 10
            if row.get("confidentiality_years"):
                try:
                    conf_years = int(row["confidentiality_years"])
                except (ValueError, TypeError):
                    conf_years = 10

            asset_input = AssetInput(
                asset_id=row["asset_id"],
                algorithm=row["algorithm"],
                crypto_use_case=row.get("crypto_use_case", "key_establishment"),
                sensitivity=row["sensitivity"].capitalize() if row.get("sensitivity") else "High",
                confidentiality_years=conf_years,
                exposure=row.get("exposure", "Internal"),
                dependencies=dep_ids,
                key_size=key_size,
                description=row.get("description") or None,
            )

            assessment = compute_risk_score(asset_input)
            ledger = evidence_ledger(assessment)

            asset = Asset(
                id=row["asset_id"],
                name=row["asset_name"],
                asset_type=row.get("asset_type", "Application"),
                description=row.get("description") or None,
                algorithm=row["algorithm"],
                key_size=key_size,
                crypto_use_case=row.get("crypto_use_case", "key_establishment"),
                sensitivity=asset_input.sensitivity,
                confidentiality_years=conf_years,
                exposure=asset_input.exposure,
                data_category=row.get("data_category") or "General",
                scan_source="inventory_seed",
                risk_score=assessment.final_score,
                raw_score=assessment.raw_score,
                severity=assessment.severity,
                risk_breakdown=ledger
            )
            session.add(asset)

        session.commit()

        # Rebuild dependency edges
        for row in rows:
            dep_names_raw = row.get("dependencies", "")
            if dep_names_raw and dep_names_raw.strip():
                for d in dep_names_raw.split("|"):
                    d_clean = d.strip()
                    if d_clean:
                        dep_id = name_to_id.get(d_clean, d_clean)
                        session.add(AssetDependency(asset_id=row["asset_id"], related_asset_id=dep_id))
        session.commit()

        # Update Settings organization details
        settings = session.exec(select(Settings).where(Settings.id == 1)).first()
        if not settings:
            settings = Settings(id=1)
            session.add(settings)
        settings.organization_name = organization_name
        settings.industry = industry
        session.add(settings)
        session.commit()

        return {
            "success": True,
            "assets_seeded": len(rows),
            "organization_name": organization_name,
            "industry": industry,
            "message": f"Successfully activated dataset for '{organization_name}' ({len(rows)} assets)."
        }
    finally:
        if owns_session:
            session.close()
