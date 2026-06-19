import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "data");
const dbPath = path.join(dataDir, "metrics.sqlite");

fs.mkdirSync(dataDir, { recursive: true });

export const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS metrics_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp REAL NOT NULL,
    throughput REAL NOT NULL,
    avg_delay REAL NOT NULL,
    conflict_count INTEGER NOT NULL,
    ai_enabled INTEGER NOT NULL
  );
`);

const insertMetric = db.prepare(`
  INSERT INTO metrics_history (timestamp, throughput, avg_delay, conflict_count, ai_enabled)
  VALUES (@timestamp, @throughput, @avgDelay, @conflictCount, @aiEnabled)
`);

const selectHistory = db.prepare(`
  SELECT
    timestamp,
    throughput,
    avg_delay AS avgDelay,
    conflict_count AS conflictCount,
    ai_enabled AS aiEnabled
  FROM metrics_history
  ORDER BY id DESC
  LIMIT ?
`);

export function saveSnapshot(snapshot) {
  if (!snapshot?.metrics) return;

  insertMetric.run({
    timestamp: Number(snapshot.simTime ?? Date.now() / 1000),
    throughput: Number(snapshot.metrics.throughput ?? 0),
    avgDelay: Number(snapshot.metrics.avgDelay ?? 0),
    conflictCount: Number(snapshot.metrics.conflictCount ?? 0),
    aiEnabled: snapshot.metrics.aiEnabled ? 1 : 0
  });
}

export function getHistory(limit = 100) {
  return selectHistory
    .all(Math.max(1, Math.min(Number(limit) || 100, 100)))
    .reverse()
    .map((row) => ({
      ...row,
      aiEnabled: Boolean(row.aiEnabled)
    }));
}
