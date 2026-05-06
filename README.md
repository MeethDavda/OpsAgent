# OpsAgent

An autonomous incident response agent. When a system alert fires, OpsAgent diagnoses the problem, applies the fix, notifies your team, and writes the post-mortem — without waking up an engineer for routine incidents.

## The Problem

On-call engineers spend 30–60 minutes per incident doing repetitive work: reading logs, deciding which runbook applies, restarting or scaling services, pasting updates into Slack, and writing post-mortems. Most of that work follows a predictable pattern. OpsAgent automates it.

## How It Works

1. An alert fires and hits the webhook endpoint
2. Redis deduplicates — identical alerts within 5 minutes are dropped
3. The Node backend forwards the alert to the Python agent
4. The LangChain ReAct agent runs a reasoning loop:
   - Reads logs to understand what happened
   - Fetches the matching runbook from the database
   - Executes the fix (restart, scale up, clear cache)
   - Notifies Slack
   - Generates a post-mortem using GPT-4.1
5. If confidence is low or severity is `critical`, the agent escalates to the on-call engineer instead of acting
6. Every thought, action, and observation is saved to the database and streamed to the frontend in real time

## Tech Stack

| Layer                     | Technology                             |
| ------------------------- | -------------------------------------- |
| Agent brain               | Python, FastAPI, LangChain ReAct       |
| LLM                       | OpenAI GPT-4.1                         |
| Webhook / API / WebSocket | Node.js, Express, TypeScript           |
| Input validation          | Zod                                    |
| Frontend                  | Next.js, shadcn/ui, Tailwind CSS       |
| Database                  | Appwrite (incidents, traces, runbooks) |
| Alert deduplication       | Redis                                  |

## Architecture

```
Alertmanager / curl
        |
        v
Node.js :3001  --Redis dedup-->  drops duplicate alerts within 5 min
        |
        | POST /run
        v
Python FastAPI :8000
        |
        v
LangChain ReAct loop
  |-- query_logs
  |-- get_runbook          --> Appwrite
  |-- execute_remediation
  |-- notify_slack         --> Slack webhook
  |-- generate_postmortem  --> OpenAI GPT-4.1
  `-- escalate_to_human    --> Slack @oncall
        |
        | saves every Thought / Action / Observation
        v
Appwrite (incidents, agent_traces, runbooks)
        |
        v
Node.js WebSocket :3001  -->  Next.js frontend (live trace stream)
```

## Agent Tools

| Tool                  | What it does                                                   |
| --------------------- | -------------------------------------------------------------- |
| `query_logs`          | Returns recent error logs for a service                        |
| `get_metrics`         | Returns CPU, memory, and latency metrics                       |
| `get_runbook`         | Fetches remediation steps from the database by incident type   |
| `execute_remediation` | Runs the fix: `restart_service`, `scale_up`, or `clear_cache`  |
| `notify_slack`        | Posts a message to the Slack webhook URL                       |
| `generate_postmortem` | Calls GPT-4.1 to write a summary, root cause, and action items |
| `escalate_to_human`   | Fires a Slack alert to @oncall when the agent is unsure        |
