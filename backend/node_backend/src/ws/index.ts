import { Server } from "http";
import { WebSocketServer, WebSocket } from "ws";

export function attachWebSocketServer(server: Server): void {
  const wss = new WebSocketServer({ server });

  wss.on("connection", (socket: WebSocket) => {
    console.log("WebSocket client connected");

    socket.on("close", () => {
      console.log("WebSocket client disconnected");
    });
  });

  // TODO: when a new AgentTrace row is saved to DB, broadcast it to all clients:
  // wss.clients.forEach(client => {
  //   if (client.readyState === WebSocket.OPEN) {
  //     client.send(JSON.stringify(traceRow));
  //   }
  // });

  console.log("WebSocket server attached");
}