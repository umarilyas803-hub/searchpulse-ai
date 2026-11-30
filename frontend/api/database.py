import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

import os
DB_PATH = "/tmp/searchpulse.db" if os.environ.get("VERCEL") else "searchpulse.db"

def init_db():
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS audits (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                target_url TEXT NOT NULL,
                domain TEXT NOT NULL,
                detected_niche TEXT,
                seo_score INTEGER,
                aeo_score INTEGER,
                geo_score INTEGER,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def save_audit(result: dict) -> int:
    init_db()
    scraped = result.get("scraped_data", {})
    audit = result.get("audit_report", {})
    now = datetime.now(timezone.utc).isoformat()

    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.execute(
            """
            INSERT INTO audits (
                target_url, domain, detected_niche, seo_score, aeo_score, geo_score, payload_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                result.get("target_url", ""),
                scraped.get("domain", ""),
                audit.get("detected_niche", ""),
                audit.get("seo_score", 0),
                audit.get("aeo_score", 0),
                audit.get("geo_score", 0),
                json.dumps(result),
                now,
            ),
        )
        conn.commit()
        return cursor.lastrowid


def list_audits(limit: int = 15) -> list[dict]:
    init_db()
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            """
            SELECT id, target_url, domain, detected_niche, seo_score, aeo_score, geo_score, created_at
            FROM audits
            ORDER BY id DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
        return [dict(r) for r in rows]


def get_audit_by_id(audit_id: int) -> dict | None:
    init_db()
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            "SELECT * FROM audits WHERE id = ?",
            (audit_id,),
        ).fetchone()
        if not row:
            return None
        data = dict(row)
        data["report"] = json.loads(data.pop("payload_json"))
        return data