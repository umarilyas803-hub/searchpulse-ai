import json
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from database import init_db, save_audit, list_audits, get_audit_by_id
from graph import audit_graph


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="SearchPulse AI — Autonomous SEO, AEO & GEO Engine v3.0",
    version="3.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AuditRequest(BaseModel):
    target_url: str
    target_niche: str = ""


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "SearchPulse AI v3.0 5-Agent Engine"}


@app.get("/api/audits")
async def fetch_audit_history():
    return {"audits": list_audits(limit=20)}


@app.get("/api/audits/{audit_id}")
async def fetch_single_audit(audit_id: int):
    record = get_audit_by_id(audit_id)
    if not record:
        raise HTTPException(status_code=404, detail="Audit record not found")
    return record


@app.post("/api/audit/stream")
async def stream_audit(req: AuditRequest):
    initial_state = {
        "target_url": req.target_url.strip(),
        "target_niche": req.target_niche.strip(),
        "scraped_data": {},
        "search_data": {},
        "audit_report": None,
        "visibility_report": None,
        "strategy_report": None,
        "critique_feedback": "",
        "revision_count": 0,
        "is_approved": False,
        "logs": [],
    }

    async def event_generator():
        final_state = dict(initial_state)
        try:
            yield f"data: {json.dumps({'type': 'start', 'message': 'Initializing 5-Agent SearchPulse v3.0 Pipeline...'})}\n\n"

            async for event in audit_graph.astream(initial_state):
                for node_name, node_output in event.items():
                    final_state.update(node_output)
                    latest_logs = node_output.get("logs", [])
                    latest_msg = latest_logs[-1] if latest_logs else f"Completed {node_name}"
                    payload = {
                        "type": "progress",
                        "node": node_name,
                        "message": latest_msg,
                        "logs": final_state.get("logs", []),
                    }
                    yield f"data: {json.dumps(payload)}\n\n"

            audit_id = save_audit(final_state)
            complete_payload = {
                "type": "complete",
                "audit_id": audit_id,
                "result": final_state,
            }
            yield f"data: {json.dumps(complete_payload)}\n\n"
        except Exception as e:
            err_payload = {"type": "error", "message": str(e)}
            yield f"data: {json.dumps(err_payload)}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")