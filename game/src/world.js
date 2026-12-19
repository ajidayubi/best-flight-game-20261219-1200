// The Emberwing archipelago: a dawn sea scattered with green islands, one
// snow-capped peak, a harbour town, a lighthouse, the postal ring course and
// the home runway on Lantern Isle. Everything is placed by hand in metres:
// x east, y north, z up. The course runs north so a fresh pilot simply
// follows the glowing rings home.

export const RUNWAY = { x: 0, y: 5200, heading: 0, length: 900, width: 46 };

export const RINGS = [
  { x: 0,    y: 700,  z: 190, r: 42, name: "Harbour Gate" },
  { x: -260, y: 1400, z: 260, r: 40, name: "Gullwing Arch" },
  { x: 240,  y: 2150, z: 150, r: 38, name: "Low over Brine Town" },
  { x: 60,   y: 2900, z: 330, r: 40, name: "Peak Shoulder" },
  { x: -220, y: 3650, z: 210, r: 36, name: "Lighthouse Turn" },
  { x: 0,    y: 4400, z: 160, r: 38, name: "Final Approach" },
];

export const ISLANDS = [
  { x: -700, y: 500,  r: 620, h: 60,  tone: "#3e7d4e" },
  { x: 850,  y: 900,  r: 520, h: 48,  tone: "#4c8a52" },
  { x: -950, y: 1900, r: 700, h: 90,  tone: "#35704a" },
  { x: 700,  y: 2300, r: 560, h: 55,  tone: "#57965a" },
  { x: -500, y: 3200, r: 880, h: 340, tone: "#4a7a63", peak: true },
  { x: 950,  y: 3500, r: 600, h: 70,  tone: "#3e7d4e" },
  { x: -800, y: 4300, r: 540, h: 52,  tone: "#4c8a52" },
  { x: 0,    y: 5400, r: 1050, h: 34, tone: "#5d9a5c", home: true },
  { x: 1500, y: 5200, r: 700, h: 80,  tone: "#35704a" },
  { x: -1600, y: 2600, r: 800, h: 110, tone: "#2f6b4c" },
  { x: 1600, y: 600,  r: 760, h: 66,  tone: "#4c8a52" },
];

export const TOWN = { x: 330, y: 2050, name: "Brine Town" };
export const LIGHTHOUSE = { x: -420, y: 3680 };

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Deterministic scatter: pine trees on the islands, houses in Brine Town,
// boats on the water. Built once; the renderer projects what is ahead.
export function buildScatter() {
  const trees = [], houses = [], boats = [], clouds = [];
  ISLANDS.forEach((isle, i) => {
    const count = isle.home ? 90 : 130;
    for (let k = 0; k < count; k++) {
      const a = hash(i * 977 + k * 13) * Math.PI * 2;
      const d = Math.sqrt(hash(i * 571 + k * 29)) * isle.r * 0.92;
      const x = isle.x + Math.cos(a) * d, y = isle.y + Math.sin(a) * d;
      if (isle.home && Math.abs(x - RUNWAY.x) < 90 && y > RUNWAY.y - 700 && y < RUNWAY.y + 700) continue;
      trees.push({ x, y, s: 9 + hash(k * 7 + i) * 9, tone: hash(k + i * 3) });
    }
  });
  for (let k = 0; k < 46; k++) {
    const a = hash(k * 31 + 7) * Math.PI * 2, d = Math.sqrt(hash(k * 17 + 3)) * 230;
    houses.push({
      x: TOWN.x + Math.cos(a) * d, y: TOWN.y + Math.sin(a) * d * 0.8,
      w: 16 + hash(k * 5) * 14, h: 12 + hash(k * 11) * 16,
      roof: ["#b5533c", "#8c4a3a", "#c96f4a", "#7a5a44"][k % 4],
      wall: ["#f2e3c6", "#e8d3ae", "#f6ecd8", "#dfc9a0"][k % 4],
    });
  }
  for (let k = 0; k < 14; k++) {
    boats.push({
      x: (hash(k * 41) - 0.5) * 2600, y: 300 + hash(k * 23) * 4600,
      a: hash(k * 3) * Math.PI * 2, sail: k % 3 !== 0,
    });
  }
  for (let k = 0; k < 26; k++) {
    clouds.push({
      x: (hash(k * 53) - 0.5) * 4200, y: hash(k * 19) * 6200 - 400,
      z: 420 + hash(k * 7) * 260, s: 90 + hash(k * 13) * 170,
    });
  }
  return { trees, houses, boats, clouds };
}

export function terrainHeightAt(x, y) {
  let h = 0;
  for (const isle of ISLANDS) {
    const d = Math.hypot(x - isle.x, y - isle.y);
    if (d < isle.r) {
      const t = 1 - d / isle.r;
      h = Math.max(h, isle.h * t * t * (3 - 2 * t));
    }
  }
  return h;
}

// Project a world point into chase-camera space. Heading 0 is north (+y),
// angles grow clockwise seen from above, like a compass.
export function project(cam, x, y, z, w, h) {
  const dx = x - cam.x, dy = y - cam.y;
  const sin = Math.sin(cam.heading), cos = Math.cos(cam.heading);
  const fwd = dx * sin + dy * cos;
  const side = dx * cos - dy * sin;
  if (fwd < 8) return null;
  const f = h * 0.92;
  return {
    sx: w / 2 + (side / fwd) * f,
    sy: h * 0.46 - ((z - cam.z) / fwd) * f + cam.pitch * f * 0.55,
    scale: f / fwd,
    fwd,
  };
}
