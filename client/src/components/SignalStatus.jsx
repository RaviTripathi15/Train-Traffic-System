import { useSimStore } from "../store/useSimStore";

const signalClass = {
  clear: "bg-green-500",
  caution: "bg-amber-500",
  stop: "bg-red-500"
};

export default function SignalStatus() {
  const signals = useSimStore((state) => state.signals);

  return (
    <section className="panel">
      <div className="border-b border-gray-800 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-100">Signal Status</h2>
      </div>
      <div className="grid grid-cols-2 gap-3 p-4">
        {signals.map((signal) => (
          <div key={signal.section} className="rounded-md border border-gray-800 bg-gray-950 p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm text-gray-300">S{signal.section}</span>
              <span className={`h-3 w-3 rounded-full ${signalClass[signal.state]}`} />
            </div>
            <div className="mt-2 text-xs capitalize text-gray-400">{signal.state}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
