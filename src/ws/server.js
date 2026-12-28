// helper function to send json object to specific client without repetetive stringify calls and ensure socket is open before sending
import { WebSocket, WebSocketServer } from "ws";
import { wsArcjet } from "../routes/arcjet.js";
import { codec } from "zod";
function sendJson(socket, payload) {
  if (socket.readyState !== WebSocket.OPEN) return;

  socket.send(JSON.stringify(payload));
}

// wss.clients are all the connected clients to the ws server(wss)
function broadcast(wss, payload) {
  for (const client of wss.clients) {
    // console.log("entered");
    if (client.readyState !== WebSocket.OPEN) continue;

    client.send(JSON.stringify(payload));
  }
}

// receives http server instance we created with express, pass it into the websocket so that it can attach to same server. http will listen at the port for normal rest reqeusts, while wss uses same server for update requests that have endpoint /ws.
export function attachWebSocketServer(server) {
  const wss = new WebSocketServer({
    server,
    path: "/ws",
    maxPayload: 1024 * 1024,
  });

  wss.on("connection", async (socket, req) => {
    if (wsArcjet) {
      try {
        const decision = await wsArcjet.protect(req);
        if (decision.isDenied()) {
          const code = decision.reason.isRateLimit() ? 1013 : 1008;
          const reason = decision.reason.isRateLimit()
            ? "rate limit exceeded"
            : "access denied";
          socket.close(code, reason);
        }
      } catch (error) {
        console.error("ws connection error", error);
        socket.close(1011, "server security error");
      }
    }
    socket.isAlive = true;
    // reply evytime client pings
    socket.on("pong", () => {
      socket.isAlive = true;
    });
    sendJson(socket, { type: "welcome" });
    socket.on("error", console.error);
  });
  // inteval to send ping from each client, if client not active terminate connection
  const interval = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) return ws.terminate();
      // setting it to false
      ws.isAlive = false;
      // when pinged replies with pong
      ws.ping();
    });
  }, 30000);

  wss.on("close", () => clearInterval(interval));

  function broadcastMatchCreated(match) {
    broadcast(wss, { type: "match_created", data: match });
  }
  return { broadcastMatchCreated };
}
