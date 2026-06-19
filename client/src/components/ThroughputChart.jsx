import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useSimStore } from "../store/useSimStore";

export default function ThroughputChart() {
  const chartData = useSimStore((state) => state.chartData);

  return (
    <section className="panel min-h-[260px]">
      <div className="border-b border-gray-800 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-100">Throughput, Last 60 Seconds</h2>
      </div>
      <div className="h-[220px] p-4">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" />
            <XAxis dataKey="time" stroke="#64748b" tick={{ fill: "#94a3b8", fontSize: 12 }} unit="s" />
            <YAxis stroke="#64748b" tick={{ fill: "#94a3b8", fontSize: 12 }} />
            <Tooltip contentStyle={{ background: "#020617", border: "1px solid #1f2937", color: "#e5e7eb" }} />
            <Legend />
            <Line type="monotone" dataKey="Manual" stroke="#94a3b8" strokeDasharray="6 4" dot={false} strokeWidth={2} />
            <Line type="monotone" dataKey="AI" stroke="#3b82f6" dot={false} strokeWidth={3} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
