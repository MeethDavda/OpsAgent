import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { getIncident, type TraceStep } from "@/lib/api";
import { Badge } from "@/components/ui/badge";

// Mock detail data until DB is wired
const MOCK_DETAIL = {
  id: "1",
  alert_name: "HighCPUUsage",
  service: "api-server",
  severity: "high" as const,
  status: "resolved" as const,
  timestamp: "2026-04-20T18:30:00Z",
  createdAt: "2026-04-20T18:30:00Z",
  traces: [
    { id: "t1", type: "action" as const, content: "query_logs", createdAt: "2026-04-20T18:30:01Z" },
    { id: "t2", type: "observation" as const, content: "[MOCK] Logs for api-server: 18:29:00Z ERROR high CPU detected, batch job spike observed.", createdAt: "2026-04-20T18:30:02Z" },
    { id: "t3", type: "action" as const, content: "get_runbook", createdAt: "2026-04-20T18:30:03Z" },
    { id: "t4", type: "observation" as const, content: "Check logs for batch jobs → scale_up to 3 replicas", createdAt: "2026-04-20T18:30:04Z" },
    { id: "t5", type: "action" as const, content: "execute_remediation", createdAt: "2026-04-20T18:30:05Z" },
    { id: "t6", type: "observation" as const, content: "[MOCK] Scaled api-server to 3 replicas.", createdAt: "2026-04-20T18:30:06Z" },
    { id: "t7", type: "action" as const, content: "notify_slack", createdAt: "2026-04-20T18:30:07Z" },
    { id: "t8", type: "observation" as const, content: "Slack notification sent.", createdAt: "2026-04-20T18:30:08Z" },
    { id: "t9", type: "action" as const, content: "generate_postmortem", createdAt: "2026-04-20T18:30:09Z" },
    { id: "t10", type: "observation" as const, content: "Post-mortem generated.", createdAt: "2026-04-20T18:30:10Z" },
  ],
  postMortem: {
    id: "pm1",
    content: `**Summary**\nOn 2026-04-20, a high CPU usage alert fired for api-server with utilization exceeding 90% for over 5 minutes. A batch job spike was identified as the cause. The service was scaled up to 3 replicas to restore normal operation.\n\n**Root Cause**\nA resource-intensive batch job caused a sustained CPU spike on api-server, exhausting available compute and degrading response times.\n\n**Action Items**\n1. Add CPU quota limits for batch jobs.\n2. Review autoscale thresholds for api-server.\n3. Document a runbook for HighCPU incidents.\n4. Set up alerting for batch job resource usage.`,
    createdAt: "2026-04-20T18:30:11Z",
  },
};

function traceStyle(type: TraceStep["type"]) {
  if (type === "action") return { label: "Action", pill: "bg-blue-500/20 text-blue-300 border-blue-500/30" };
  if (type === "thought") return { label: "Thought", pill: "bg-purple-500/20 text-purple-300 border-purple-500/30" };
  return { label: "Observation", pill: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" };
}

export default async function IncidentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = (await getIncident(id)) ?? (id === "1" ? MOCK_DETAIL : null);

  if (!data) notFound();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{data.alert_name}</h1>
          <p className="mt-1 font-mono text-sm text-muted-foreground">{data.service}</p>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="capitalize">{data.severity}</Badge>
          <Badge variant="outline" className="capitalize">{data.status}</Badge>
        </div>
      </div>

      {/* Agent Trace */}
      <section>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground uppercase tracking-wider">
          Agent Trace
        </h2>
        <div className="rounded-xl bg-[#0f1117] border border-white/10 p-4 space-y-2 font-mono text-sm">
          {data.traces.map((step) => {
            const { label, pill } = traceStyle(step.type);
            return (
              <div key={step.id} className="flex gap-3 items-start">
                <span className={`mt-0.5 shrink-0 rounded-full border px-2 py-0.5 text-xs ${pill}`}>
                  {label}
                </span>
                <span className="text-zinc-300 leading-relaxed">{step.content}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Post-mortem */}
      {data.postMortem && (
        <section>
          <h2 className="mb-3 text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Post-mortem
          </h2>
          <div className="rounded-xl border border-border bg-card p-6 prose prose-sm max-w-none">
            <ReactMarkdown>{data.postMortem.content}</ReactMarkdown>
          </div>
        </section>
      )}
    </div>
  );
}
