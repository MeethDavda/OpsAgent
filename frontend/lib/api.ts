const API_URL = "http://localhost:3001";

export type Severity = "critical" | "high" | "medium" | "low";
export type IncidentStatus = "active" | "resolved" | "escalated";

export interface Incident {
  id: string;
  alert_name: string;
  service: string;
  severity: Severity;
  status: IncidentStatus;
  timestamp: string;
  createdAt: string;
}

export interface TraceStep {
  id: string;
  type: "thought" | "action" | "observation";
  content: string;
  createdAt: string;
}

export interface PostMortem {
  id: string;
  content: string;
  createdAt: string;
}

export interface IncidentDetail extends Incident {
  traces: TraceStep[];
  postMortem: PostMortem | null;
}

export interface Runbook {
  id: string;
  trigger: string;
  steps: string;
  createdAt: string;
}

// mock data

const MOCK_INCIDENTS: Incident[] = [
  {
    id: "1",
    alert_name: "HighCPUUsage",
    service: "api-server",
    severity: "high",
    status: "resolved",
    timestamp: "2026-04-20T18:30:00Z",
    createdAt: "2026-04-20T18:30:00Z",
  },
  {
    id: "2",
    alert_name: "ServiceDown",
    service: "auth-service",
    severity: "critical",
    status: "escalated",
    timestamp: "2026-04-21T09:15:00Z",
    createdAt: "2026-04-21T09:15:00Z",
  },
];

const MOCK_RUNBOOKS: Runbook[] = [
  {
    id: "1",
    trigger: "HighCPU",
    steps: "Check logs for batch jobs → scale_up to 3 replicas",
    createdAt: "2026-04-01T00:00:00Z",
  },
  {
    id: "2",
    trigger: "ServiceDown",
    steps: "restart_service → wait 30s → escalate if still down",
    createdAt: "2026-04-01T00:00:00Z",
  },
  {
    id: "3",
    trigger: "OOMKilled",
    steps: "restart_service → scale_up to 2 replicas",
    createdAt: "2026-04-01T00:00:00Z",
  },
  {
    id: "4",
    trigger: "DiskFull",
    steps: "clear_cache → notify team → escalate if still >90%",
    createdAt: "2026-04-01T00:00:00Z",
  },
  {
    id: "5",
    trigger: "HighLatency",
    steps: "Check DB latency → if app issue: restart + scale_up",
    createdAt: "2026-04-01T00:00:00Z",
  },
];

// --- API functions ---

export async function getIncidents(): Promise<Incident[]> {
  try {
    const res = await fetch(`${API_URL}/incidents`, { cache: "no-store" });
    const data = await res.json();
    const mapped = data.map((r: Record<string, unknown>) => ({
      ...r,
      id: (r["$id"] ?? r.id) as string,
    }));
    return mapped.length > 0 ? mapped : MOCK_INCIDENTS;
  } catch {
    return MOCK_INCIDENTS;
  }
}

export async function getIncident(id: string): Promise<IncidentDetail | null> {
  try {
    const res = await fetch(`${API_URL}/incidents/${id}`, {
      cache: "no-store",
    });
    return await res.json();
  } catch {
    return null;
  }
}

export async function getRunbooks(): Promise<Runbook[]> {
  try {
    const res = await fetch(`${API_URL}/runbooks`, { cache: "no-store" });
    const data = await res.json();
    return data.length > 0 ? data : MOCK_RUNBOOKS;
  } catch {
    return MOCK_RUNBOOKS;
  }
}

export async function createRunbook(data: {
  trigger: string;
  steps: string;
}): Promise<Runbook> {
  // TODO: POST /runbooks
  return {
    id: Date.now().toString(),
    ...data,
    createdAt: new Date().toISOString(),
  };
}

export async function updateRunbook(
  id: string,
  data: { trigger: string; steps: string }
): Promise<Runbook> {
  // TODO: PUT /runbooks/:id
  return { id, ...data, createdAt: new Date().toISOString() };
}

export async function deleteRunbook(id: string): Promise<void> {
  // TODO: DELETE /runbooks/:id
  console.log("deleteRunbook stub:", id);
}
