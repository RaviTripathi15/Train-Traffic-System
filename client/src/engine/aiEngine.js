const SECTION_COUNT = 6;
const TRAIN_LENGTH = 42;
const SAFE_HEADWAY = 50;
const SPAWN_GAP = 95;

export function createSections(trackWidth = 900) {
  const sectionWidth = trackWidth / SECTION_COUNT;
  return Array.from({ length: SECTION_COUNT }, (_, index) => ({
    id: index + 1,
    label: `S${index + 1}`,
    start: index * sectionWidth,
    end: (index + 1) * sectionWidth
  }));
}

export function getTrainSection(x, trackWidth) {
  if (x < 0) return 1;
  if (x > trackWidth) return SECTION_COUNT;
  return Math.min(SECTION_COUNT, Math.max(1, Math.floor((x / trackWidth) * SECTION_COUNT) + 1));
}

export function createTrain(id, options = {}) {
  return {
    id: `T${String(id).padStart(2, "0")}`,
    x: options.x ?? -TRAIN_LENGTH,
    speed: options.speed ?? 0,
    targetSpeed: 0,
    section: 1,
    delay: 0,
    color: options.color ?? "#3b82f6",
    exited: false
  };
}

export function computeSignals(trains, sections, incidentSection, aiEnabled = true) {
  const occupancy = new Map();

  for (const section of sections) {
    occupancy.set(section.id, trains.filter((train) => train.section === section.id && !train.exited));
  }

  return sections.map((section) => {
    const nextSection = section.id + 1;
    const lookaheadSection = section.id + 2;
    const nextOccupied = occupancy.get(nextSection)?.length > 0;
    const lookaheadOccupied = occupancy.get(lookaheadSection)?.length > 0;
    const incidentAhead = incidentSection === nextSection;

    if (incidentAhead || nextOccupied) {
      return { section: section.id, state: "stop", advisory: "Stop: block ahead occupied" };
    }

    if (lookaheadOccupied) {
      return aiEnabled
        ? { section: section.id, state: "caution", advisory: "AI caution: reduce speed for moving block" }
        : { section: section.id, state: "stop", advisory: "Manual stop: fixed-block lookahead occupied" };
    }

    return { section: section.id, state: "clear", advisory: "Clear" };
  });
}

export function updateTrains(trains, signals, speedLimit, aiEnabled, dt, trackWidth, incidentSection) {
  const exited = [];
  const sorted = [...trains].sort((a, b) => a.x - b.x);
  const maxPixelsPerSecond = (speedLimit / 160) * 210;

  const updated = sorted.map((train, index) => {
    const section = getTrainSection(train.x, trackWidth);
    const signal = signals.find((item) => item.section === section);
    let targetSpeed = maxPixelsPerSecond;

    if (incidentSection === section) targetSpeed = 0;
    if (signal?.state === "stop") targetSpeed = 0;
    if (signal?.state === "caution") targetSpeed = aiEnabled ? maxPixelsPerSecond * 0.4 : 0;

    const frontTrain = sorted[index + 1];
    if (aiEnabled && frontTrain) {
      const gap = frontTrain.x - train.x - TRAIN_LENGTH;
      const fasterRearTrain = train.speed > frontTrain.speed || targetSpeed > frontTrain.speed;
      if (gap < SAFE_HEADWAY * 2 && fasterRearTrain) {
        const headwayFactor = Math.max(0.12, gap / (SAFE_HEADWAY * 2));
        targetSpeed = Math.min(targetSpeed, maxPixelsPerSecond * headwayFactor);
      }
    }

    const speed = train.speed + (targetSpeed - train.speed) * 0.05;
    const x = train.x + speed * dt;
    const delay = train.delay + (speed < maxPixelsPerSecond * 0.05 ? dt : 0);

    if (x > trackWidth + TRAIN_LENGTH) {
      exited.push({ ...train, x, speed, delay, exited: true });
    }

    return {
      ...train,
      x,
      speed,
      targetSpeed,
      delay,
      section: getTrainSection(x, trackWidth),
      exited: x > trackWidth + TRAIN_LENGTH
    };
  });

  return {
    trains: updated.filter((train) => !train.exited),
    exited
  };
}

export function detectConflicts(trains) {
  const conflicts = [];
  const sorted = [...trains].sort((a, b) => a.x - b.x);

  for (let index = 0; index < sorted.length - 1; index += 1) {
    const rear = sorted[index];
    const front = sorted[index + 1];
    const gap = front.x - rear.x - TRAIN_LENGTH;

    if (gap >= 0 && gap < SAFE_HEADWAY) {
      conflicts.push({ rearId: rear.id, frontId: front.id, gap: Number(gap.toFixed(1)) });
    }
  }

  return conflicts;
}

export function shouldSpawnTrain(trains, targetDensity) {
  if (trains.length >= targetDensity) return false;
  const nearest = trains.reduce((min, train) => Math.min(min, train.x), Infinity);
  return nearest > SPAWN_GAP || nearest === Infinity;
}

export function createMetricSnapshot({ simTime, exitedTotal, trains, conflictCount, aiEnabled }) {
  const elapsedMinutes = Math.max(simTime / 60, 1 / 60);
  const throughput = Number(((exitedTotal / elapsedMinutes) * 60).toFixed(1));
  const avgDelay = trains.length
    ? Number((trains.reduce((sum, train) => sum + train.delay, 0) / trains.length).toFixed(1))
    : 0;

  return {
    throughput,
    avgDelay,
    conflictCount,
    aiEnabled
  };
}
