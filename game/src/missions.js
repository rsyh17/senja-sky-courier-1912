// missions.js — the three sorties Senja Sky Courier offers, and the ring
// courses each one flies. A course is a list of gates in world space:
// x is metres right of the route line, y is altitude in metres, z is metres
// ahead of the start. The pilot must thread the gates in order, then land.

export const MISSIONS = [
  {
    id: "ring-run",
    name: "1 · Ring Run",
    brief: "Thread 6 golden rings over the lagoon, then land at Pulau Senja.",
    fuel: 100,
    wind: 0,
    storm: 2,
    rings: [
      { x: 0, y: 320, z: 900 },
      { x: -140, y: 380, z: 1900 },
      { x: 120, y: 300, z: 2900 },
      { x: 220, y: 430, z: 3900 },
      { x: -60, y: 350, z: 4900 },
      { x: 0, y: 260, z: 5900 },
    ],
    runwayZ: 7600,
  },
  {
    id: "storm-mail",
    name: "2 · Storm Mail",
    brief: "Urgent medicine through 8 rings. Storm cells bite — keep clear.",
    fuel: 82,
    wind: 6,
    storm: 6,
    rings: [
      { x: 80, y: 360, z: 900 },
      { x: -220, y: 460, z: 1800 },
      { x: -40, y: 290, z: 2700 },
      { x: 260, y: 400, z: 3600 },
      { x: 60, y: 520, z: 4500 },
      { x: -260, y: 380, z: 5400 },
      { x: -80, y: 300, z: 6300 },
      { x: 40, y: 240, z: 7200 },
    ],
    runwayZ: 9000,
  },
  {
    id: "sunset-landing",
    name: "3 · Sunset Landing",
    brief: "A short hop home: 4 low rings and a gentle touchdown at dusk.",
    fuel: 64,
    wind: -4,
    storm: 1,
    rings: [
      { x: -90, y: 300, z: 900 },
      { x: 110, y: 340, z: 1900 },
      { x: 0, y: 250, z: 2900 },
      { x: 0, y: 180, z: 3900 },
    ],
    runwayZ: 5600,
  },
];

// Storm cells sit beside the route; flying through one shakes the airframe
// and costs hull. Their positions are derived from the course so every
// mission keeps its own weather without a second hand-written table.
export function stormCells(mission) {
  const cells = [];
  for (let i = 0; i < mission.storm; i++) {
    const ring = mission.rings[(i * 2 + 1) % mission.rings.length];
    cells.push({
      x: ring.x + (i % 2 === 0 ? 330 : -330),
      y: ring.y + 40,
      z: ring.z + 420,
      radius: 190,
    });
  }
  return cells;
}

// The grade a finished sortie earns, from rings, hull and touchdown quality.
export function sortieGrade(state) {
  const ringShare = state.ringsDone / state.mission.rings.length;
  const score = Math.round(
    ringShare * 55 + state.hull * 0.25 + state.landingScore * 0.2,
  );
  if (score >= 88) return { score, label: "S — Postmaster of the Skies" };
  if (score >= 74) return { score, label: "A — First-Class Courier" };
  if (score >= 58) return { score, label: "B — Reliable Air Mail" };
  if (score >= 40) return { score, label: "C — Mail Delivered, Mostly" };
  return { score, label: "D — The Sea Got Some Letters" };
}
