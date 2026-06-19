import { useEffect, useRef } from "react";
import { useSimStore } from "../store/useSimStore";

const signalColors = {
  clear: "#22c55e",
  caution: "#f59e0b",
  stop: "#ef4444"
};

function drawSleeper(ctx, x, y) {
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x, y + 18);
  ctx.stroke();
}

export default function TrackCanvas() {
  const canvasRef = useRef(null);
  const wrapperRef = useRef(null);
  const trains = useSimStore((state) => state.trains);
  const sections = useSimStore((state) => state.sections);
  const signals = useSimStore((state) => state.signals);
  const incidentSection = useSimStore((state) => state.incidentSection);
  const setTrackWidth = useSimStore((state) => state.setTrackWidth);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return undefined;

    const resizeObserver = new ResizeObserver(([entry]) => {
      const width = Math.floor(entry.contentRect.width);
      setTrackWidth(width);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = width * ratio;
      canvas.height = 340 * ratio;
      canvas.style.width = `${width}px`;
      canvas.style.height = "340px";
    });

    resizeObserver.observe(wrapper);
    return () => resizeObserver.disconnect();
  }, [setTrackWidth]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;

    const ratio = window.devicePixelRatio || 1;
    const width = wrapper.clientWidth || 900;
    const height = 340;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const trackY = 170;
    ctx.fillStyle = "#020617";
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(24, trackY - 8);
    ctx.lineTo(width - 24, trackY - 8);
    ctx.moveTo(24, trackY + 8);
    ctx.lineTo(width - 24, trackY + 8);
    ctx.stroke();

    for (let x = 32; x < width - 24; x += 24) {
      drawSleeper(ctx, x, trackY);
    }

    sections.forEach((section) => {
      const x = section.start;
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 70);
      ctx.lineTo(x, 268);
      ctx.stroke();

      ctx.fillStyle = "#94a3b8";
      ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(section.label, section.start + 12, 92);

      if (incidentSection === section.id) {
        ctx.fillStyle = "rgba(239, 68, 68, 0.18)";
        ctx.fillRect(section.start, 68, section.end - section.start, 205);
        ctx.fillStyle = "#fecaca";
        ctx.fillText("INCIDENT", section.start + 12, 256);
      }

      const signal = signals.find((item) => item.section === section.id);
      const signalX = Math.min(section.end - 22, width - 34);
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(signalX, trackY - 48);
      ctx.lineTo(signalX, trackY - 15);
      ctx.stroke();
      ctx.fillStyle = signalColors[signal?.state] ?? "#64748b";
      ctx.beginPath();
      ctx.arc(signalX, trackY - 54, 8, 0, Math.PI * 2);
      ctx.fill();
    });

    trains.forEach((train) => {
      const x = train.x;
      const trainWidth = 42;
      ctx.fillStyle = train.color || "#3b82f6";
      ctx.fillRect(x, trackY - 31, trainWidth, 22);
      ctx.fillStyle = "#dbeafe";
      ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(train.id, x + 7, trackY - 16);
      ctx.fillStyle = "#93c5fd";
      ctx.fillText(`${Math.max(0, train.speed).toFixed(0)} px/s`, x - 2, trackY + 36);
    });
  }, [trains, sections, signals, incidentSection]);

  return (
    <section className="panel overflow-hidden">
      <div className="border-b border-gray-800 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-100">Track Control Board</h2>
      </div>
      <div ref={wrapperRef} className="h-[340px] w-full">
        <canvas ref={canvasRef} aria-label="Live train traffic simulation canvas" />
      </div>
    </section>
  );
}
