import { create } from "zustand";
import { io } from "socket.io-client";
import {
  computeSignals,
  createMetricSnapshot,
  createSections,
  createTrain,
  detectConflicts,
  shouldSpawnTrain,
  updateTrains
} from "../engine/aiEngine";

const socket = io("http://127.0.0.1:4000", {
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 500,
  transports: ["websocket", "polling"]
});

let rafId = null;
let lastFrame = performance.now();
let trainId = 1;
let lastMetricSample = 0;
let lastChartSample = 0;
let lastSocketPush = 0;
let lastSavePush = 0;
const seenConflictPairs = new Set();

function log(type, message, simTime) {
  return {
    id: `${Date.now()}-${Math.random()}`,
    type,
    message,
    time: Number(simTime.toFixed(1))
  };
}

function initialState() {
  const sections = createSections(900);
  return {
    connected: false,
    running: false,
    trackWidth: 900,
    simTime: 0,
    aiEnabled: true,
    density: 4,
    speedLimit: 100,
    incidentSection: null,
    trains: [createTrain(trainId++, { x: 60 }), createTrain(trainId++, { x: -80 })],
    sections,
    signals: computeSignals([], sections, null, true),
    events: [log("info", "Simulation initialized", 0)],
    metrics: { throughput: 0, avgDelay: 0, conflictCount: 0, aiEnabled: true },
    chartData: [],
    exitedTotal: 0,
    manualBaseline: 0,
    throughputTrend: 0
  };
}

export const useSimStore = create((set, get) => ({
  ...initialState(),
  boot() {
    socket.off("connect");
    socket.off("disconnect");
    socket.on("connect", () => set({ connected: true }));
    socket.on("disconnect", () => set({ connected: false }));

    if (!get().running) {
      set({ running: true });
      lastFrame = performance.now();
      rafId = requestAnimationFrame(get().step);
    }
  },
  setTrackWidth(width) {
    const trackWidth = Math.max(480, width);
    set({ trackWidth, sections: createSections(trackWidth) });
  },
  step(now) {
    const current = get();
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;

    const simTime = current.simTime + dt;
    let events = current.events;
    let trains = current.trains;

    if (shouldSpawnTrain(trains, current.density)) {
      const train = createTrain(trainId++);
      trains = [...trains, train];
      events = [log("info", `${train.id} spawned`, simTime), ...events].slice(0, 120);
    }

    const sections = createSections(current.trackWidth);
    const signals = computeSignals(trains, sections, current.incidentSection, current.aiEnabled);
    const movement = updateTrains(
      trains,
      signals,
      current.speedLimit,
      current.aiEnabled,
      dt,
      current.trackWidth,
      current.incidentSection
    );

    trains = movement.trains;
    let exitedTotal = current.exitedTotal + movement.exited.length;

    for (const train of movement.exited) {
      events = [log("ok", `${train.id} exited with ${train.delay.toFixed(1)}s delay`, simTime), ...events].slice(0, 120);
    }

    const conflicts = detectConflicts(trains);
    let conflictCount = current.metrics.conflictCount;

    for (const conflict of conflicts) {
      const key = `${conflict.rearId}-${conflict.frontId}`;
      if (seenConflictPairs.has(key)) continue;
      seenConflictPairs.add(key);
      conflictCount += 1;
      events = [
        log(
          current.aiEnabled ? "warn" : "err",
          current.aiEnabled
            ? `AI resolved headway conflict: ${conflict.rearId} behind ${conflict.frontId}`
            : `Collision risk logged: ${conflict.rearId} behind ${conflict.frontId}`,
          simTime
        ),
        ...events
      ].slice(0, 120);
    }

    if (current.aiEnabled && conflicts.length === 0) {
      seenConflictPairs.clear();
    }

    let metrics = current.metrics;
    let chartData = current.chartData;
    let throughputTrend = current.throughputTrend;
    const manualBaseline = current.manualBaseline + (dt * Math.max(1, current.density) * current.speedLimit) / 2200;

    if (simTime - lastMetricSample >= 1) {
      const previous = metrics.throughput;
      metrics = createMetricSnapshot({ simTime, exitedTotal, trains, conflictCount, aiEnabled: current.aiEnabled });
      throughputTrend = metrics.throughput - previous;
      lastMetricSample = simTime;
    } else {
      metrics = { ...metrics, conflictCount, aiEnabled: current.aiEnabled };
    }

    if (simTime - lastChartSample >= 5) {
      chartData = [
        ...chartData,
        {
          time: Math.round(simTime),
          Manual: Number(manualBaseline.toFixed(1)),
          AI: current.aiEnabled ? metrics.throughput : 0
        }
      ].filter((point) => point.time >= simTime - 60);
      lastChartSample = simTime;
    }

    const snapshot = {
      simTime,
      trains,
      sections,
      signals,
      events,
      metrics,
      incidentSection: current.incidentSection
    };

    if (now - lastSocketPush >= 100) {
      socket.emit("sim:state", snapshot);
      lastSocketPush = now;
    }

    if (now - lastSavePush >= 5000) {
      socket.emit("metrics:snapshot", snapshot);
      lastSavePush = now;
    }

    set({
      simTime,
      trains,
      sections,
      signals,
      events,
      metrics,
      chartData,
      exitedTotal,
      manualBaseline,
      throughputTrend
    });

    rafId = requestAnimationFrame(get().step);
  },
  setDensity(density) {
    const nextDensity = Number(density);
    set((state) => ({
      density: nextDensity,
      events: [log("info", `Traffic density set to ${nextDensity}`, state.simTime), ...state.events].slice(0, 120)
    }));
  },
  setSpeedLimit(speedLimit) {
    const nextSpeed = Number(speedLimit);
    set((state) => ({
      speedLimit: nextSpeed,
      events: [log("info", `Speed limit set to ${nextSpeed} km/h`, state.simTime), ...state.events].slice(0, 120)
    }));
  },
  toggleAi() {
    set((state) => ({
      aiEnabled: !state.aiEnabled,
      metrics: { ...state.metrics, conflictCount: !state.aiEnabled ? 0 : state.metrics.conflictCount, aiEnabled: !state.aiEnabled },
      events: [log("info", `AI control ${!state.aiEnabled ? "enabled" : "disabled"}`, state.simTime), ...state.events].slice(0, 120)
    }));
    if (!get().aiEnabled) return;
    seenConflictPairs.clear();
  },
  applyScenario(scenario) {
    const state = get();
    if (scenario === "normal") {
      set({
        ...initialState(),
        connected: state.connected,
        running: true,
        events: [log("info", "Scenario changed: normal operations", state.simTime)]
      });
      return;
    }

    if (scenario === "peak") {
      set({ density: 8, incidentSection: null, events: [log("warn", "Scenario changed: peak hour rush", state.simTime), ...state.events].slice(0, 120) });
      return;
    }

    if (scenario === "incident") {
      set({ incidentSection: 3, events: [log("err", "Scenario changed: section 3 blocked", state.simTime), ...state.events].slice(0, 120) });
      return;
    }

    if (scenario === "merge") {
      get().injectConflict("Scenario changed: merge conflict");
    }
  },
  injectConflict(message = "Conflict injected") {
    set((state) => {
      const baseX = Math.min(state.trackWidth - 180, Math.max(120, state.trackWidth * 0.38));
      const trains = [
        ...state.trains,
        createTrain(trainId++, { x: baseX, speed: 60, color: "#60a5fa" }),
        createTrain(trainId++, { x: baseX - 32, speed: 85, color: "#93c5fd" })
      ].slice(-8);
      return {
        trains,
        events: [log("warn", message, state.simTime), ...state.events].slice(0, 120)
      };
    });
  },
  resetIncident() {
    set((state) => ({
      incidentSection: null,
      events: [log("ok", "Incident cleared", state.simTime), ...state.events].slice(0, 120)
    }));
  },
  stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    set({ running: false });
  }
}));
