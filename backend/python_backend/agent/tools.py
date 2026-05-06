"""
Mock implementations of all 7 agent tools.
Replace each mock with a real integration once the scaffold is validated end-to-end.
"""

import os
import httpx
from openai import OpenAI
from langchain.tools import tool

_openai = OpenAI()


@tool
def query_logs(service: str) -> str:
    """Return recent error logs for a service."""
    return (
        f"[MOCK] Logs for {service}: "
        "2026-04-20T18:29:00Z ERROR high CPU detected, batch job spike observed."
    )
 

@tool
def get_metrics(service: str) -> str:
    """Return CPU/memory/latency metrics for a service."""
    return (
        f"[MOCK] Metrics for {service}: "
        "cpu=92%, memory=55%, p99_latency=320ms"
    )


@tool
def get_runbook(incident_type: str) -> str:
    """Fetch remediation steps from the DB by incident type."""
    runbooks = {
        "HighCPU": "Check logs for batch jobs → scale_up to 3 replicas",
        "ServiceDown": "restart_service → wait 30s → escalate if still down",
        "OOMKilled": "restart_service → scale_up to 2 replicas",
        "DiskFull": "clear_cache → notify team → escalate if still >90%",
        "HighLatency": "Check DB latency → if app issue: restart + scale_up",
    }
    return runbooks.get(incident_type, f"[MOCK] No runbook found for '{incident_type}'")


@tool
def execute_remediation(input: str) -> str:
    """Run a fix on a service. Input must be JSON: {"action": "restart_service|scale_up|clear_cache", "service": "<name>", "replicas": 1}"""
    import json
    args = json.loads(input) if isinstance(input, str) else input
    action = args["action"]
    service = args["service"]
    replicas = args.get("replicas", 1)
    if action == "restart_service":
        return f"[MOCK] Restarted {service} successfully."
    if action == "scale_up":
        return f"[MOCK] Scaled {service} to {replicas} replicas."
    if action == "clear_cache":
        return f"[MOCK] Cleared cache for {service}."
    return f"[MOCK] Unknown action '{action}'."


@tool
def notify_slack(message: str) -> str:
    """Send a message to the Slack webhook URL defined in SLACK_WEBHOOK_URL env var."""
    webhook_url = os.getenv("SLACK_WEBHOOK_URL")
    if not webhook_url:
        return "[MOCK] SLACK_WEBHOOK_URL not set — skipping real send."
    try:
        httpx.post(webhook_url, json={"text": message}, timeout=5)
        return "Slack notification sent."
    except Exception as exc:
        return f"Slack send failed: {exc}"


@tool
def generate_postmortem(incident_summary: str) -> str:
    """Generate a post-mortem report using GPT-4.1. Input: a plain-text summary of what happened."""
    response = _openai.chat.completions.create(
        model="gpt-4.1",
        messages=[
            {
                "role": "system",
                "content": (
                    "You are an SRE writing a concise incident post-mortem. "
                    "Structure your response with three sections:\n"
                    "**Summary:** one paragraph\n"
                    "**Root Cause:** one paragraph\n"
                    "**Action Items:** a numbered list"
                ),
            },
            {"role": "user", "content": f"Incident details:\n{incident_summary}"},
        ],
        temperature=0.3,
    )
    if(response):
        print("open ai called")
    return response.choices[0].message.content or "Post-mortem generation failed."


@tool
def escalate_to_human(input: str) -> str:
    """Escalate to the on-call engineer. Input must be JSON: {"reason": "<why>", "service": "<name>"}"""
    import json
    args = json.loads(input) if isinstance(input, str) else input
    reason = args["reason"]
    service = args["service"]
    webhook_url = os.getenv("SLACK_WEBHOOK_URL")
    msg = f":rotating_light: *OpsAgent escalation* — {service}: {reason}"
    if not webhook_url:
        return f"[MOCK] Would escalate: {msg}"
    try:
        httpx.post(webhook_url, json={"text": msg}, timeout=5)
        return "Escalation sent to @oncall."
    except Exception as exc:
        return f"Escalation failed: {exc}"


ALL_TOOLS = [
    query_logs,
    get_metrics,
    get_runbook,
    execute_remediation,
    notify_slack,
    generate_postmortem,
    escalate_to_human,
]
