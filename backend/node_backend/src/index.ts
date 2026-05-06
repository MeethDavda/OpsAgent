import "dotenv/config";
import { createServer } from "http";
import express from "express";
import { registerWebhookRoutes } from "./webhook";
const cors = require("cors");
import { registerApiRoutes } from "./api";
// import { attachWebSocketServer } from "./ws";
const app = express();
app.use(cors());
app.use(express.json());

registerWebhookRoutes(app);
registerApiRoutes(app);

const PORT = Number(process.env.PORT) || 3001;
const server = createServer(app);

// attachWebSocketServer(server);

server.listen(PORT, () => {
  console.log(`node_backend listening on port ${PORT}`);
});
