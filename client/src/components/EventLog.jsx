import { useSimStore } from "../store/useSimStore";

const eventClasses = {
  info: "border-blue-500/40 bg-blue-500/10 text-blue-200",
  ok: "border-green-500/40 bg-green-500/10 text-green-200",
  warn: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  err: "border-red-500/40 bg-red-500/10 text-red-200"
};

export default function EventLog() {
  const events = useSimStore((state) => state.events);

  return (
    <section className="panel flex min-h-[280px] flex-1 flex-col">
      <div className="border-b border-gray-800 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-100">Event Log</h2>
      </div>
      <div className="max-h-[360px] space-y-2 overflow-auto p-3 font-mono text-xs">
        {events.map((event) => (
          <div key={event.id} className={`rounded-md border px-3 py-2 ${eventClasses[event.type] ?? eventClasses.info}`}>
            <div className="text-[11px] opacity-75">T+{event.time.toFixed(1)}s</div>
            <div>{event.message}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
