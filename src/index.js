import express from "express";
import { matchRouter } from "./routes/matches.js";
import http from "http";
import { attachWebSocketServer } from "./ws/server.js";
import { securityMiddleware } from "./routes/arcjet.js";

const app = express();
const PORT = Number(process.env.PORT || 8000);
const HOST = process.env.HOST || "0.0.0.0";

const server = http.createServer(app);

app.use(express.json());
// app.get("/", (req, res) => {
//   res.status(200).json({ message: "welcome " });
// });

app.get("/", (req, res) => {
  res.send("hello from express");
});

app.use(securityMiddleware());

app.use("/matches", matchRouter);

const { broadcastMatchCreated } = attachWebSocketServer(server);

app.locals.broadcastMatchCreated = broadcastMatchCreated;
server.listen(PORT, HOST, () => {
  const baseURL =
    HOST === "0.0.0.0" ? `http://localhost:${PORT}` : `http://${HOST}:${PORT}`;
  console.log(`listening on server ${baseURL}`);
  console.log(`wss on server ${baseURL.replace("http", "ws")}/ws`);
});
