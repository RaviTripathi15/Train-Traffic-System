import cors from "cors";
import express from "express";
import http from "node:http";
import { Server } from "socket.io";
import { saveSnapshot } from "./db.js";
import metricsRouter from "./routes/metrics.js";

const PORT = Number(process.env.PORT) || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://127.0.0.1:5173";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ["GET", "POST"]
  },
  connectionStateRecovery: {}
});

let latestState = {
  simTime: 0,
  trains: [],
  sections: [],
  signals: [],
  events: [],
  metrics: {
    throughput: 0,
    avgDelay: 0,
    conflictCount: 0,
    aiEnabled: true
  }
};

let lastSavedAt = 0;

app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json({ limit: "1mb" }));
app.use("/api/metrics", metricsRouter);

io.on("connection", (socket) => {
  socket.emit("sim:tick", latestState);

  socket.on("sim:state", (state) => {
    if (!state || typeof state !== "object") return;
    latestState = state;
  });

  socket.on("metrics:snapshot", (snapshot) => {
    latestState = snapshot || latestState;
    const now = Date.now();
    if (now - lastSavedAt >= 5000) {
      saveSnapshot(latestState);
      lastSavedAt = now;
    }
  });
});

setInterval(() => {
  io.emit("sim:tick", latestState);
}, 100);

server.listen(PORT, () => {
  console.log(`Server listening on http://127.0.0.1:${PORT}`);
});
