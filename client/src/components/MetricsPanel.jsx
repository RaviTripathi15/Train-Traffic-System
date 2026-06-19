import { useSimStore } from "../store/useSimStore";

function MetricCard({ label, value, tone = "text-gray-100", suffix = "", helper }) {
  return (
    <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
      <div className="text-xs uppercase tracking-wide text-gray-500">{label}</div>
      <div className={`mt-2 font-mono text-2xl font-semibold ${tone}`}>
        {value}
        <span className="text-base text-gray-500">{suffix}</span>
      </div>
      {helper ? <div className="mt-1 text-xs text-gray-500">{helper}</div> : null}
    </div>
  );
}

export default function MetricsPanel() {
  const metrics = useSimStore((state) => state.metrics);
  const throughputTrend = useSimStore((state) => state.throughputTrend);
  const aiEnabled = useSimStore((state) => state.aiEnabled);
  const trend = throughputTrend > 0 ? "up" : throughputTrend < 0 ? "down" : "flat";

  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Throughput" value={metrics.throughput.toFixed(1)} suffix=" /hr" tone="text-green-400" helper={`Trend: ${trend}`} />
      <MetricCard label="Average Delay" value={metrics.avgDelay.toFixed(1)} suffix=" s" tone={metrics.avgDelay > 3 ? "text-red-400" : "text-gray-100"} />
      <MetricCard label="Conflicts Detected" value={metrics.conflictCount} tone={metrics.conflictCount ? "text-red-400" : "text-gray-100"} />
      <MetricCard label="AI Mode" value={aiEnabled ? "ON" : "OFF"} tone={aiEnabled ? "text-green-400" : "text-gray-400"} helper={aiEnabled ? "Moving-block control active" : "Fixed-block manual mode"} />
    </section>
  );
}
