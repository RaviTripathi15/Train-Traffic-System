# AI Train Traffic Control System

AI Train Traffic Control System is a full-stack railway traffic dashboard that compares fixed-block manual control with AI-assisted moving-block control. The simulation runs in the browser at 60fps, while the Node.js server streams the latest state over Socket.io and stores metric snapshots in SQLite.

## Setup

```bash
npm install
npm run dev
```

The app starts both services concurrently:

- Client: http://127.0.0.1:5173
- Server: http://127.0.0.1:4000

## Feature List

- Six-section single-line railway simulation
- Responsive HTML5 Canvas track with sleepers, section dividers, train labels, speed readouts, and signal posts
- Manual fixed-block mode and AI moving-block mode
- Dynamic signal states: clear, caution, and stop
- Conflict detection when trains are closer than 50px
- AI speed advisory to resolve headway conflicts
- Scenario controls for normal operations, peak hour rush, track incident, and merge conflict
- Live KPI cards for throughput, delay, conflicts, and AI status
- Recharts throughput chart with manual and AI lines
- Real-time event log with typed severity colors
- Socket.io reconnect support
- SQLite metric history endpoint at `GET /api/metrics/history`

## Architecture

```text
                    +-------------------------------+
                    | React + Vite Client           |
                    |                               |
                    | Zustand simulation store      |
                    | client/src/engine/aiEngine.js |
                    | Canvas + Recharts UI          |
                    +---------------+---------------+
                                    |
                           Socket.io snapshots
                                    |
                    +---------------v---------------+
                    | Node.js + Express Server      |
                    | emits sim:tick every 100ms    |
                    | REST metrics route            |
                    +---------------+---------------+
                                    |
                         5 second metric snapshots
                                    |
                    +---------------v---------------+
                    | SQLite via better-sqlite3     |
                    | server/data/metrics.sqlite    |
                    +-------------------------------+
```

## How The AI Algorithm Works

Manual mode uses fixed-block signaling. A train can only proceed when the next section and the lookahead block are empty. If a conflict is forced manually, the system logs the collision risk but does not resolve it.

AI mode uses moving-block behavior. It still stops trains when the next section is occupied or blocked by an incident, but when a train is two sections ahead it issues a caution signal instead of a full stop. Trains under caution slow to 40 percent speed. The AI also compares each rear train with the train ahead; if the rear train is faster and the gap is shrinking, it reduces the rear train's target speed to preserve safe headway.

Throughput is calculated as:

```text
trains exited per minute * 60
```

Average delay accumulates whenever a train moves at less than 5 percent of its allowed speed.
