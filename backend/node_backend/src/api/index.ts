import * as dotenv from "dotenv";
import * as path from "path";
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

import { Application, Request, Response } from "express";
import { Client, Query, TablesDB } from "node-appwrite";

const client = new Client()
  .setEndpoint("https://sfo.cloud.appwrite.io/v1")
  .setProject(process.env.APPWRITE_PROJECT_ID || "")
  .setKey(process.env.APPWRITE_API_KEY || "");

const tablesDB = new TablesDB(client);

export function registerApiRoutes(app: Application): void {
  app.get("/incidents", async (_req: Request, res: Response) => {
    try {
      const result = await tablesDB.listRows({
        databaseId: process.env.APPWRITE_DATABASE_ID || "",
        tableId: process.env.APPWRITE_INCIDENTS_TABLE_ID || "",
        queries: [Query.orderDesc("$createdAt")],
      });
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: err });
    }
  });

  app.get("/incidents/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const [incident, traces] = await Promise.all([
        tablesDB.getRow({
          databaseId: process.env.APPWRITE_DATABASE_ID || "",
          tableId: process.env.APPWRITE_INCIDENTS_TABLE_ID || "",
          rowId: id,
        }),
        tablesDB.listRows({
          databaseId: process.env.APPWRITE_DATABASE_ID || "",
          tableId: process.env.APPWRITE_TRACES_TABLE_ID || "",
          queries: [
            Query.equal("incident_id", id),
            Query.orderAsc("$createdAt"),
          ],
        }),
      ]);

      res.json({ ...incident, traces: traces.rows });
    } catch (err) {
      res.status(404).json({ error: "Incident not found" });
    }
  });

  app.get("/runbooks", async (_req: Request, res: Response) => {
    try {
      const results = await tablesDB.listRows({
        databaseId: process.env.APPWRITE_DATABASE_ID || "",
        tableId: process.env.APPWRITE_RUNBOOKS_TABLE_ID || "",
        queries: [Query.orderDesc("$createdAt")],
      });
      res.json(results.rows);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch runbooks" });
    }
  });
}
