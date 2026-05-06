# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What We're Building

An autonomous incident response agent. When a system alert fires, the agent:

1. Reads logs and metrics
2. Picks the right runbook
3. Executes the fix (restart/scale up)
4. Notifies Slack
5. Writes a post-mortem

If confidence is low or severity is critical → escalate to human instead.

---

## Service Layout

```
backend/
  python_backend/   # Python FastAPI — agent brain + LangChain ReAct loop
    agent/          # tools.py, loop.py, prompts.py
    api/            # main.py — FastAPI POST /run endpoint
  node_backend/     # Node.js TypeScript — webhook receiver, REST API, WebSocket
    src/
      webhook/      # POST /webhook + Redis dedup
      api/          # GET /incidents, /runbooks
      ws/           # WebSocket server (streams agent trace to frontend)
prisma/             # schema.prisma, migrations/, seed.ts
frontend/           # Next.js + shadcn/ui dashboard
  app/
    incidents/[id]/ # Incident detail: trace cards + post-mortem
    runbooks/       # Runbooks CRUD
  components/
  lib/              # api.ts — typed fetch helpers
```

---

## Development Commands

### Python agent (backend/python_backend/)
```bash
pip install -r requirements.txt
uvicorn api.main:app --reload --port 8000
pytest                        # run all tests
pytest tests/test_tools.py    # run a single test file
ruff check . && ruff format . # lint + format
```

### Node.js service (backend/node_backend/)
```bash
npm install
npm run dev       # ts-node-dev with hot reload
npm test          # jest
npm run lint      # eslint
```

### Frontend (frontend/)
```bash
npm install
npm run dev       # Next.js dev server on :3000
npm run build && npm start
npm run lint
```

### Database (Prisma)
```bash
npx prisma migrate dev    # apply migrations + regenerate client
npx prisma db seed        # seed runbooks
npx prisma studio         # browse data
```

### Trigger a test incident
```bash
curl -X POST http://localhost:3001/webhook \
  -H "Content-Type: application/json" \
  -d '{"alert_name":"HighCPUUsage","service":"api-server","severity":"high","timestamp":"2026-04-20T18:30:00Z","annotations":{"summary":"CPU above 90% for 5 min"}}'
```

---

## Architecture: How Services Connect

```
Alertmanager / curl
        │
        ▼
Node.js :3001  ──Redis dedup──► discards duplicate alerts within 5 min
        │
        │ POST /run (HTTP)
        ▼
Python FastAPI :8000
        │
        ▼
LangChain ReAct loop
  ├── query_logs
  ├── get_metrics
  ├── get_runbook  ──► PostgreSQL
  ├── execute_remediation
  ├── notify_slack  ──► Slack webhook URL (env)
  ├── generate_postmortem  ──► OpenAI GPT-4.1
  └── escalate_to_human  ──► Slack @oncall
        │
        │ saves every Thought/Action/Observation
        ▼
PostgreSQL (via Prisma)
        │
        ▼
Node.js WebSocket :3002  ──► Next.js frontend (live trace stream)
```

The `node_backend` layer owns: webhook ingestion, REST API for the frontend, WebSocket fan-out.  
The `python_backend` layer owns: all agent reasoning and tool execution.  
They communicate via a single HTTP call (`POST /run`).

---

## Agent Tools

Implement all tools as mocks first, then replace with real integrations.

| Tool                  | What It Does                                               |
| --------------------- | ---------------------------------------------------------- |
| `query_logs`          | Returns recent error logs for a service                    |
| `get_metrics`         | Returns CPU/memory/latency for a service                   |
| `get_runbook`         | Fetches remediation steps from DB by incident type         |
| `execute_remediation` | Runs fix: `restart_service`, `scale_up`, `clear_cache`     |
| `notify_slack`        | Sends message to Slack webhook URL from env                |
| `generate_postmortem` | Calls GPT-4.1 to write summary + root cause + action items |
| `escalate_to_human`   | Fires Slack alert with @oncall when agent is unsure        |

---

## Agent System Prompt

```
You are OpsAgent, an autonomous incident response agent.

When given an alert:
1. Call query_logs to understand what happened
2. Call get_runbook to find the right fix
3. Call execute_remediation to apply the fix
4. Call notify_slack to inform the team
5. Call generate_postmortem to close the incident

Rules:
1. Always query logs BEFORE taking any action
2. If confidence < 80% OR severity is 'critical' → call escalate_to_human instead
3. Max 10 tool calls per incident
4. Never run destructive actions (delete, drop, purge) without human confirmation
```

---

## Seed Runbooks

| Trigger       | Steps                                               |
| ------------- | --------------------------------------------------- |
| `HighCPU`     | Check logs for batch jobs → scale_up to 3 replicas  |
| `ServiceDown` | restart_service → wait 30s → escalate if still down |
| `OOMKilled`   | restart_service → scale_up to 2 replicas            |
| `DiskFull`    | clear_cache → notify team → escalate if still >90%  |
| `HighLatency` | Check DB latency → if app issue: restart + scale_up |

Insert via `prisma/seed.ts` on `prisma db seed`.

---

## Build Order

1. `prisma/schema.prisma` — Incident, AgentTrace, Runbook, PostMortem models + migrations
2. `prisma/seed.ts` — insert runbooks + mock log fixtures
3. `backend/agent/tools.py` — all 7 tools as mocks
4. `backend/agent/loop.py` — LangChain ReAct agent wired to tools
5. `backend/api/main.py` — FastAPI `POST /run` endpoint
6. `node/src/webhook/` — Express receiver + Redis dedup → calls Python `/run`
7. `node/src/ws/` — WebSocket server, subscribe to DB trace inserts
8. `node/src/api/` — REST: `GET /incidents`, `GET /incidents/:id`, `GET /runbooks`
9. `frontend/` — incident list page with live status
10. `frontend/` — incident detail: trace cards streaming + post-mortem section
11. `frontend/` — runbooks CRUD page

---

## Done When

- POST to `/webhook` triggers agent within 1 second
- Agent completes 5–7 tool calls and resolves incident
- Every Thought/Action/Observation row saved to `AgentTrace` table
- Frontend streams live agent trace via WebSocket in real time
- Post-mortem renders on incident detail page
