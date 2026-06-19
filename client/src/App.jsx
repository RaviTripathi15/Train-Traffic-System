import { useEffect } from "react";
import ControlPanel from "./components/ControlPanel";
import EventLog from "./components/EventLog";
import MetricsPanel from "./components/MetricsPanel";
import SignalStatus from "./components/SignalStatus";
import ThroughputChart from "./components/ThroughputChart";
import TrackCanvas from "./components/TrackCanvas";
import { useSimStore } from "./store/useSimStore";

export default function App() {
  const boot = useSimStore((state) => state.boot);
  const connected = useSimStore((state) => state.connected);
  const simTime = useSimStore((state) => state.simTime);

  useEffect(() => {
    boot();
  }, [boot]);

  return (
    <main className="min-h-screen bg-gray-950 text-gray-100">
      <header className="border-b border-gray-800 bg-gray-950/95 px-5 py-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-xl font-semibold">AI Train Traffic Control System</h1>
            <p className="mt-1 text-sm text-gray-500">Real-time moving-block signal control and throughput optimization</p>
          </div>
          <div className="flex items-center gap-3 font-mono text-sm">
            <span className={`rounded-full border px-3 py-1 ${connected ? "border-green-500/50 text-green-300" : "border-red-500/50 text-red-300"}`}>
              {connected ? "SERVER ONLINE" : "RECONNECTING"}
            </span>
            <span className="rounded-full border border-gray-800 px-3 py-1 text-gray-400">T+{simTime.toFixed(1)}s</span>
          </div>
        </div>
      </header>

      <div className="grid gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <MetricsPanel />
          <TrackCanvas />
          <ThroughputChart />
        </div>
        <aside className="flex flex-col gap-4">
          <ControlPanel />
          <SignalStatus />
          <EventLog />
        </aside>
      </div>
    </main>
  );
}
