// helper function to send json object to specific client without repetetive stringify calls and ensure socket is open before sending
import { WebSocket, WebSocketServer } from "ws";
function sendJson(socket, payload) {
  if (socket.readyState !== WebSocket.OPEN) return;

  socket.send(JSON.stringify(payload));
}

// wss.clients are all the connected clients to the ws server(wss)
function broadcast(wss, payload) {
  for (const client of wss.clients) {
    // console.log("entered");
    if (client.readyState !== WebSocket.OPEN) return;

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

  wss.on("connection", (socket) => {
    sendJson(socket, { type: "welcome" });
    socket.on("error", console.error);
  });

  function broadcastMatchCreated(match) {
    broadcast(wss, { type: "match_created", data: match });
  }
  return { broadcastMatchCreated };
}
