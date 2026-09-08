"""
database.py

SQLite engine/session setup via SQLModel — per the locked tech choice
(SQLite + SQLModel; no Postgres, no auth, no multi-tenant management for
the hackathon prototype).

The DB file lives under data/ alongside novabank_demo.csv so the whole
demo — source data and seeded results — travels together as one folder.
This also matches the execution plan's offline-fallback approach: the
seeded .db file can be committed once it's stable, so the demo doesn't
depend on the seed script (or a network) running successfully live.
"""

from __future__ import annotations

from pathlib import Path
from typing import Iterator

from sqlmodel import Session, SQLModel, create_engine

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DB_PATH = PROJECT_ROOT / "data" / "quantumshield.db"
DATABASE_URL = f"sqlite:///{DB_PATH}"

# check_same_thread=False is required so the same engine can later be shared
# across FastAPI's request-handling threads.
engine = create_engine(DATABASE_URL, echo=False, connect_args={"check_same_thread": False})


def init_db() -> None:
    """Create all tables if they don't already exist. Safe to call repeatedly."""
    from app import models  # noqa: F401  (import registers tables on SQLModel.metadata)

    SQLModel.metadata.create_all(engine)


def get_session() -> Iterator[Session]:
    """FastAPI dependency for later routes; also usable directly via `with`."""
    with Session(engine) as session:
        yield session
