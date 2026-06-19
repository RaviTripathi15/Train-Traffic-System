import { useSimStore } from "../store/useSimStore";

export default function ControlPanel() {
  const density = useSimStore((state) => state.density);
  const speedLimit = useSimStore((state) => state.speedLimit);
  const aiEnabled = useSimStore((state) => state.aiEnabled);
  const incidentSection = useSimStore((state) => state.incidentSection);
  const setDensity = useSimStore((state) => state.setDensity);
  const setSpeedLimit = useSimStore((state) => state.setSpeedLimit);
  const toggleAi = useSimStore((state) => state.toggleAi);
  const applyScenario = useSimStore((state) => state.applyScenario);
  const injectConflict = useSimStore((state) => state.injectConflict);
  const resetIncident = useSimStore((state) => state.resetIncident);

  return (
    <section className="panel">
      <div className="border-b border-gray-800 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-100">Controls</h2>
      </div>
      <div className="space-y-5 p-4">
        <label className="block">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-gray-300">Traffic density</span>
            <span className="font-mono text-gray-100">{density}</span>
          </div>
          <input className="w-full accent-green-500" min="1" max="8" type="range" value={density} onChange={(event) => setDensity(event.target.value)} />
        </label>

        <label className="block">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-gray-300">Speed limit</span>
            <span className="font-mono text-gray-100">{speedLimit} km/h</span>
          </div>
          <input className="w-full accent-blue-500" min="40" max="160" step="5" type="range" value={speedLimit} onChange={(event) => setSpeedLimit(event.target.value)} />
        </label>

        <label className="block text-sm text-gray-300">
          <span className="mb-2 block">Scenario</span>
          <select className="w-full rounded-md border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100" defaultValue="normal" onChange={(event) => applyScenario(event.target.value)}>
            <option value="normal">Normal operations</option>
            <option value="peak">Peak hour rush</option>
            <option value="incident">Track incident</option>
            <option value="merge">Merge conflict</option>
          </select>
        </label>

        <button
          className={`w-full rounded-md border px-4 py-2 text-sm font-semibold ${aiEnabled ? "border-green-500 bg-green-500/15 text-green-200" : "border-gray-700 bg-gray-950 text-gray-300"}`}
          type="button"
          onClick={toggleAi}
        >
          {aiEnabled ? "Disable AI Control" : "Enable AI Control"}
        </button>

        <button className="w-full rounded-md border border-amber-500/60 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-200" type="button" onClick={() => injectConflict()}>
          Inject conflict
        </button>

        {incidentSection ? (
          <button className="w-full rounded-md border border-red-500/60 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-200" type="button" onClick={resetIncident}>
            Clear section {incidentSection} incident
          </button>
        ) : null}
      </div>
    </section>
  );
}
