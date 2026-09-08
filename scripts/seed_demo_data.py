"""
scripts/seed_demo_data.py

Loads data/novabank_demo.csv, computes each asset's deterministic risk
score via the locked app/risk_engine.py, and upserts the results into
SQLite. Safe to rerun: assets are upserted by their natural asset_id
primary key (never inserted blindly), so rerunning never creates
duplicates — and dependency edges are fully rebuilt each run so a CSV
edit can never leave stale edges behind.

Scope note: this script does NOT call Gemini, build FastAPI routes, or
touch the dashboard. It only proves out the persistence foundation, per
the current build-order rules.

Usage:
    python scripts/seed_demo_data.py
"""

from __future__ import annotations

import csv
import sys
from pathlib import Path

# Allow running as `python scripts/seed_demo_data.py` from the project root
# without needing the package installed.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlmodel import Session, select

from app.database import engine, init_db
from app.models import Asset, AssetDependency
from app.risk_engine import AssetInput, compute_risk_score, evidence_ledger

CSV_PATH = Path(__file__).resolve().parent.parent / "data" / "novabank_demo.csv"


def _parse_dependencies(raw: str) -> list[str]:
    """CSV stores dependencies as pipe-separated asset NAMES, e.g. 'Payment API|Identity Service'."""
    if not raw or not raw.strip():
        return []
    return [d.strip() for d in raw.split("|") if d.strip()]


def load_rows(csv_path: Path) -> list[dict]:
    with csv_path.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def build_name_to_id_map(rows: list[dict]) -> dict[str, str]:
    return {row["asset_name"]: row["asset_id"] for row in rows}


def _resolve_dependency_ids(row: dict, name_to_id: dict[str, str]) -> list[str]:
    dep_ids = []
    for dep_name in _parse_dependencies(row["dependencies"]):
        dep_id = name_to_id.get(dep_name)
        if dep_id is None:
            raise ValueError(
                f"{row['asset_id']}: dependency '{dep_name}' does not match any "
                f"asset_name in the CSV — check for a typo or a renamed asset."
            )
        dep_ids.append(dep_id)
    return dep_ids


def seed(csv_path: Path = CSV_PATH) -> int:
    """Seeds/updates all assets from the CSV. Returns the number of rows processed."""
    init_db()

    rows = load_rows(csv_path)
    name_to_id = build_name_to_id_map(rows)

    with Session(engine) as session:
        for row in rows:
            dep_ids = _resolve_dependency_ids(row, name_to_id)

            asset_input = AssetInput(
                asset_id=row["asset_id"],
                algorithm=row["algorithm"],
                crypto_use_case=row["crypto_use_case"],
                sensitivity=row["sensitivity"],
                confidentiality_years=int(row["confidentiality_years"]),
                exposure=row["exposure"],
                dependencies=dep_ids,
                key_size=int(row["key_size"]) if row.get("key_size") else None,
                description=row.get("description") or None,
            )

            assessment = compute_risk_score(asset_input)
            ledger = evidence_ledger(assessment)

            asset = session.get(Asset, row["asset_id"])
            is_new = asset is None
            if is_new:
                asset = Asset(id=row["asset_id"])

            asset.name = row["asset_name"]
            asset.asset_type = row["asset_type"]
            asset.description = row.get("description") or None
            asset.algorithm = row["algorithm"]  # raw string, never normalized here
            asset.key_size = int(row["key_size"]) if row.get("key_size") else None
            asset.crypto_use_case = row["crypto_use_case"]
            asset.sensitivity = row["sensitivity"]
            asset.confidentiality_years = int(row["confidentiality_years"])
            asset.exposure = row["exposure"]
            asset.data_category = row.get("data_category") or None
            asset.scan_source = "demo_inventory"

            asset.risk_score = assessment.final_score
            asset.raw_score = assessment.raw_score
            asset.severity = assessment.severity
            asset.risk_breakdown = ledger

            session.add(asset)

        session.commit()

        # Rebuild dependency edges from scratch every run. Edges carry no
        # independent identity worth preserving across runs, and this is the
        # simplest way to guarantee reruns never accumulate stale/duplicate
        # edges after a CSV edit.
        for existing_edge in session.exec(select(AssetDependency)).all():
            session.delete(existing_edge)
        session.commit()

        for row in rows:
            for dep_id in _resolve_dependency_ids(row, name_to_id):
                session.add(AssetDependency(asset_id=row["asset_id"], related_asset_id=dep_id))
        session.commit()

    return len(rows)


def verify() -> None:
    """Prints every asset's score/severity and asserts A01 lands on 94/Critical."""
    with Session(engine) as session:
        assets = session.exec(select(Asset)).all()
        edge_count = len(session.exec(select(AssetDependency)).all())

    assets_sorted = sorted(assets, key=lambda a: -a.risk_score)

    print(f"\n{'ID':4} {'Score':>5}  {'Severity':<8} Name")
    print("-" * 50)
    for a in assets_sorted:
        print(f"{a.id:4} {a.risk_score:>5}  {a.severity:<8} {a.name}")

    print(f"\n{len(assets)} assets, {edge_count} dependency edges in the database.")

    a01 = next(a for a in assets if a.id == "A01")
    assert a01.risk_score == 94 and a01.severity == "Critical", (
        f"A01 expected 94/Critical, got {a01.risk_score}/{a01.severity}"
    )
    print("A01 verification passed: 94 / Critical.")


if __name__ == "__main__":
    count = seed()
    print(f"Seeded/updated {count} assets from {CSV_PATH.name}.")
    verify()
