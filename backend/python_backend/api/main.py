from dotenv import load_dotenv
load_dotenv()

import os
import json
from fastapi import FastAPI
from pydantic import BaseModel
from appwrite.client import Client
from appwrite.services.tables_db import TablesDB
from appwrite.id import ID

from agent.loop import run_agent

app = FastAPI(title="OpsAgent Python Backend")

_appwrite = Client()
_appwrite.set_endpoint("https://sfo.cloud.appwrite.io/v1")
_appwrite.set_project(os.environ.get("APPWRITE_PROJECT_ID", ""))
_appwrite.set_key(os.environ.get("APPWRITE_API_KEY", ""))
_db = TablesDB(_appwrite)

DB_ID = os.environ.get("APPWRITE_DATABASE_ID", "")
INCIDENTS_TABLE = os.environ.get("APPWRITE_INCIDENTS_TABLE_ID", "incidents")
TRACES_TABLE = os.environ.get("APPWRITE_TRACES_TABLE_ID", "agent_traces")


class AlertPayload(BaseModel):
    alert_name: str
    service: str
    severity: str
    timestamp: str
    annotations: dict = {}


class RunResponse(BaseModel):
    status: str
    incident_id: str
    trace: list[dict]


@app.post("/run", response_model=RunResponse)
async def run(payload: AlertPayload):
    trace = run_agent(payload.model_dump())

    doc = _db.create_row(
        database_id=DB_ID,
        table_id=INCIDENTS_TABLE,
        row_id=ID.unique(),
        data={
            "alert_name": payload.alert_name,
            "service": payload.service,
            "severity": payload.severity,
            "timestamp": payload.timestamp,
            "status": "resolved",
        },
    )

    for i, step in enumerate(trace):
        _db.create_row(
            database_id=DB_ID,
            table_id=TRACES_TABLE,
            row_id=ID.unique(),
            data={
                "incident_id": doc.id,
                "type": step["type"],
                "content": step["content"],
            },
        )

    return RunResponse(status="completed", incident_id=doc.id, trace=trace)


@app.get("/health")
async def health():
    return {"ok": True}
