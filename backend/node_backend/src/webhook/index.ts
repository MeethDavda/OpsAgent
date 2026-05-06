import { Application, Request, Response } from "express";
import Redis from "ioredis";
import { z } from "zod";

const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
  connectTimeout: 5000,
  lazyConnect: true,
  maxRetriesPerRequest: 0,
  enableOfflineQueue: false,
});

let redisReady = false;
redis.on("ready", () => {
  redisReady = true;
});
redis.on("error", () => {
  redisReady = false;
});

const DEDUP_TTL_SECONDS = 300;

const AlertSchema = z.object({
  alert_name: z.string().min(1),
  service: z.string().min(1),
  severity: z.enum(["critical", "high", "medium", "low"]),
  timestamp: z.string(),
});

const AgentResponseSchema = z.object({
  status: z.string(),
  incident_id: z.string(),
  trace: z.array(
    z.object({
      type: z.enum(["thought", "action", "observation"]),
      content: z.string(),
    })
  ),
});

export function registerWebhookRoutes(app: Application): void {
  app.post("/webhook", async (req: Request, res: Response) => {
    const parsed = AlertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues });
      return;
    }

    const alert = parsed.data;
    const dedupKey = `alert:${alert.alert_name}:${alert.service}`;

    if (redisReady) {
      const alreadySeen = await redis.get(dedupKey);
      if (alreadySeen) {
        res.status(200).json({
          status: "duplicate",
          message: "Alert suppressed (within 5-min window)",
        });
        return;
      }
      await redis.set(dedupKey, "1", "EX", DEDUP_TTL_SECONDS);
    }

    const agentUrl = process.env.PYTHON_AGENT_URL || "http://localhost:8000";
    let agentResult = null;

    try {
      const response = await fetch(`${agentUrl}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(alert),
      });
      const raw = await response.json();
      const agentParsed = AgentResponseSchema.safeParse(raw);
      if (!agentParsed.success) {
        console.warn(
          "Unexpected agent response shape:",
          agentParsed.error.issues
        );
        agentResult = raw;
      } else {
        agentResult = agentParsed.data;
      }
    } catch (err) {
      console.warn("Python agent unreachable:", (err as Error).message);
    }

    res.status(202).json({ status: "accepted", alert, agentResult });
  });
}
