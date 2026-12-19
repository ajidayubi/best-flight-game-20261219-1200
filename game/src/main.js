// Emberwing Post — a dawn mail flight over a hand-placed archipelago.
// Thread the postal rings, mind fuel, stall and crosswind, then put the
// little red biplane down on Lantern Isle. Chase or cockpit view, keyboard
// and mouse, synthesized engine and wind, three sorties, one stamped grade.

import { ISLANDS, RINGS, RUNWAY, TOWN, LIGHTHOUSE, buildScatter, terrainHeightAt, project } from "./world.js";
import { drawAircraft, drawCockpitFrame } from "./plane.js";
import { drawInstrumentPanel, drawFlightTapes } from "./hud.js";
import { MISSIONS, gradeSortie } from "./missions.js";
import { FlightAudio } from "./audio.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const scatter = buildScatter();
const audio = new FlightAudio();
const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");

let W = 1280, H = 800;
function resize() {
  W = canvas.width = Math.min(1600, window.innerWidth);
  H = canvas.height = Math.min(1000, window.innerHeight);
}
window.addEventListener("resize", resize);
resize();

const S = {
  mode: "title", mission: MISSIONS[0], camera: "chase",
  x: 0, y: -350, z: 230, heading: 0, pitch: 0.02, roll: 0,
  speed: 40, throttle: 0.72, fuel: 100, damage: 0, wind: 0.25,
  gearDown: true, flaps: false, stalled: false, vsi: 0,
  ringsHit: 0, ringAccuracy: 0, nextRing: 0, time: 0,
  landed: false, crashed: false, landingQuality: 0, message: "", messageT: 0,
  prop: 0, t: 0, shake: 0, finished: false,
};
const keys = {};
let mouseSteer = null;

function resetSortie(mission) {
  Object.assign(S, {
    mode: "flying", mission, x: 0, y: -350, z: 230, heading: 0,
    pitch: 0.02, roll: 0, speed: 40, throttle: 0.72,
    fuel: mission.fuel, damage: mission.damage, wind: mission.wind,
    gearDown: true, flaps: false, stalled: false, vsi: 0,
    ringsHit: 0, ringAccuracy: 0, nextRing: 0, time: 0,
    landed: false, crashed: false, landingQuality: 0, finished: false,
    message: mission.title + " — follow the golden rings north", messageT: 5,
  });
  document.getElementById("titleScreen").classList.add("hidden");
  document.getElementById("resultScreen").classList.add("hidden");
  audio.start();
}

function headingDeg() { return ((S.heading * 180 / Math.PI) % 360 + 360) % 360; }

function step(dt) {
  S.t += dt;
  S.prop += dt * (6 + S.throttle * 46);
  if (S.messageT > 0) S.messageT -= dt;
  if (S.mode !== "flying") return;
  S.time += dt;

  // --- controls: arrows / WASD bank and pitch, Shift/Ctrl or wheel throttle,
  // mouse position steers when held over the canvas.
  let rollIn = 0, pitchIn = 0;
  if (keys.ArrowLeft || keys.KeyA) rollIn -= 1;
  if (keys.ArrowRight || keys.KeyD) rollIn += 1;
  if (keys.ArrowUp || keys.KeyW) pitchIn -= 1;   // push: nose down
  if (keys.ArrowDown || keys.KeyS) pitchIn += 1; // pull: nose up
  if (mouseSteer) {
    rollIn += mouseSteer.x * 1.4;
    pitchIn += mouseSteer.y * 1.1;
  }
  if (keys.ShiftLeft || keys.ShiftRight) S.throttle = Math.min(1, S.throttle + dt * 0.55);
  if (keys.ControlLeft || keys.ControlRight) S.throttle = Math.max(0, S.throttle - dt * 0.55);

  const authority = Math.min(1, S.speed / 34);
  S.roll += (rollIn * 0.85 * authority - S.roll) * Math.min(1, dt * 3.2);
  S.pitch += (pitchIn * 0.34 * authority - S.pitch) * Math.min(1, dt * 2.1);
  S.heading += Math.sin(S.roll) * 0.42 * authority * dt * (38 / Math.max(20, S.speed));

  // --- energy: engine vs drag vs gravity; stall when slow and nose-high.
  const thrust = S.fuel > 0 ? S.throttle * 15 : 0;
  const drag = 0.0042 * S.speed * S.speed + (S.gearDown ? 0.7 : 0) + (S.flaps ? 1.5 : 0);
  S.speed += (thrust - drag - Math.sin(S.pitch) * 9.4) * dt;
  S.speed = Math.max(9, Math.min(74, S.speed));
  S.stalled = S.speed < (S.flaps ? 21 : 25);
  if (S.stalled) {
    S.pitch -= dt * 0.55;                       // nose drops on its own
    S.shake = Math.min(1, S.shake + dt * 3);
    if (Math.random() < dt * 2.4) audio.stallBuzz();
  } else S.shake = Math.max(0, S.shake - dt * 2.4);

  // --- wind: a steady crosswind plus gusts that grow with the mission.
  const gust = Math.sin(S.t * 0.7) * 0.5 + Math.sin(S.t * 1.9 + 2) * 0.3;
  const windX = S.wind * (2.2 + gust * 2.4);
  const prevY = S.y;
  S.x += (Math.sin(S.heading) * S.speed + windX) * dt;
  S.y += Math.cos(S.heading) * S.speed * dt;
  const lift = S.stalled ? -7.5 : Math.sin(S.pitch) * S.speed - Math.max(0, 30 - S.speed) * 0.22;
  S.vsi = lift * 196.85; // feet per minute, for the tape
  S.z += lift * dt;
  S.z = Math.min(950, S.z);

  if (S.fuel > 0) S.fuel = Math.max(0, S.fuel - dt * (0.22 + S.throttle * S.throttle * 0.85));
  else if (!S.finished && S.messageT <= 0) { S.message = "Tank dry — glide her home, pilot"; S.messageT = 4; }

  // Storm Return: hauling hard turns on a hurt airframe costs structure.
  if (S.mission.id === "storm-return" && Math.abs(S.roll) > 0.62 && S.speed > 46) {
    S.damage = Math.min(100, S.damage + dt * 2.6);
    S.shake = Math.min(1, S.shake + dt * 2);
  }
  if (S.damage >= 100 && !S.finished) finishSortie(false, "The airframe gave up over the water.");

  // --- rings: crossing the ring's plane inside its hoop scores.
  const ring = RINGS[S.nextRing];
  if (ring && prevY < ring.y && S.y >= ring.y && Math.abs(Math.cos(S.heading)) > 0.35) {
    const miss = Math.hypot(S.x - ring.x, S.z - ring.z);
    if (miss <= ring.r) {
      S.ringsHit++;
      S.ringAccuracy += Math.round((1 - miss / ring.r) * 400);
      S.message = ring.name + " threaded!  " + S.ringsHit + " of " + RINGS.length;
      audio.ringChime(S.ringsHit);
    } else {
      S.message = "Missed " + ring.name + " — the post waits for no one";
      audio.tone(220, 0.35, "triangle", 0.12);
    }
    S.messageT = 3.6;
    S.nextRing++;
  }

  // --- ground contact: a landing on the runway, a ditching, or a crash.
  const ground = terrainHeightAt(S.x, S.y);
  if (S.z <= ground + 2.2 && !S.finished) {
    const onRunway = Math.abs(S.x - RUNWAY.x) < RUNWAY.width / 2 + 8 &&
      S.y > RUNWAY.y - RUNWAY.length / 2 && S.y < RUNWAY.y + RUNWAY.length / 2;
    const aligned = Math.abs(((headingDeg() + 180) % 360) - 180) < 26 || Math.abs(headingDeg() - 180) < 26;
    const gentle = lift > -4.6 && S.speed < 46;
    if (onRunway && aligned && gentle && S.gearDown) {
      S.landed = true;
      S.landingQuality = Math.max(0, 1 - Math.abs(lift) / 4.6) * 0.6 +
        Math.max(0, 1 - Math.abs(S.x - RUNWAY.x) / 30) * 0.4;
      S.z = ground + 2.2;
      audio.thud(false);
      finishSortie(true, S.landingQuality > 0.72
        ? "A greaser. The mail boat crew applauds from the dock."
        : "Down in one piece, if not exactly gracefully.");
    } else if (ground <= 0.5 && gentle && S.speed < 38) {
      finishSortie(false, "Ditched in the bay. The post is soggy but the pilot swims.");
      audio.thud(true);
    } else {
      S.crashed = true;
      audio.thud(true);
      finishSortie(false, !S.gearDown && onRunway
        ? "Belly-flopped with the gear up. The Emberwing deserves better."
        : "That arrival was more geology than aviation.");
    }
  }
  audio.update(S.throttle, S.speed * 1.94, S.mode === "flying");
}

function finishSortie(landed, note) {
  S.finished = true;
  S.mode = "result";
  const g = gradeSortie(S.mission, {
    ringsHit: S.ringsHit, ringAccuracy: S.ringAccuracy, time: S.time,
    damage: S.damage, fuel: S.fuel, landed, landingQuality: S.landingQuality,
  });
  const mm = Math.floor(S.time / 60), ss = String(Math.floor(S.time % 60)).padStart(2, "0");
  document.getElementById("resultStamp").textContent = g.stamp;
  document.getElementById("resultNote").textContent = note;
  document.getElementById("resultRows").innerHTML = [
    ["Postal rings", S.ringsHit + " / " + RINGS.length, g.ringPts],
    ["Sortie time", mm + ":" + ss + " (par " + Math.floor(S.mission.par / 60) + ":" + String(S.mission.par % 60).padStart(2, "0") + ")", g.timePts],
    ["Airframe care", Math.round(100 - S.damage) + "% intact", g.carePts],
    ["Fuel remaining", Math.round(S.fuel) + "%", g.fuelPts],
    ["Landing", landed ? "on Lantern Isle" : "—", g.landPts],
  ].map(([a, b, c]) => `<tr><td>${a}</td><td>${b}</td><td class="pts">${c}</td></tr>`).join("") +
    `<tr class="total"><td colspan="2">TOTAL</td><td class="pts">${g.total}</td></tr>`;
  document.getElementById("resultScreen").classList.remove("hidden");
  audio.update(0, 0, false);
}

// ---------------------------------------------------------------- rendering
function drawSky() {
  const horizonY = H * 0.46 + S.pitch * H * 0.5;
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 40);
  sky.addColorStop(0, "#2e4a7a");
  sky.addColorStop(0.42, "#7d9cc4");
  sky.addColorStop(0.72, "#e8b07e");
  sky.addColorStop(1, "#ffd9a0");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizonY + 2);
  // dawn sun, low in the east (right of a northbound pilot)
  const sunX = W * 0.78 - Math.sin(S.heading) * W * 0.4;
  const glow = ctx.createRadialGradient(sunX, horizonY - 46, 8, sunX, horizonY - 46, 300);
  glow.addColorStop(0, "rgba(255,236,190,0.95)");
  glow.addColorStop(0.18, "rgba(255,196,120,0.55)");
  glow.addColorStop(1, "rgba(255,180,110,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 320, horizonY - 360, 640, 380);
  ctx.fillStyle = "#fff3d0";
  ctx.beginPath(); ctx.arc(sunX, horizonY - 46, 30, 0, Math.PI * 2); ctx.fill();
  // far peaks silhouette
  ctx.fillStyle = "rgba(74,92,128,0.55)";
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  for (let i = 0; i <= 12; i++) {
    const px = W * i / 12;
    const py = horizonY - 26 - Math.abs(Math.sin(i * 2.3 + S.heading * 2)) * 74;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(W, horizonY);
  ctx.closePath(); ctx.fill();
  // sea
  const sea = ctx.createLinearGradient(0, horizonY, 0, H);
  sea.addColorStop(0, "#e9b98a");
  sea.addColorStop(0.16, "#5d8aa8");
  sea.addColorStop(0.55, "#2f6488");
  sea.addColorStop(1, "#1d4a6b");
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizonY, W, H - horizonY);
  // sun glitter path
  ctx.fillStyle = "rgba(255,214,150,0.20)";
  ctx.beginPath();
  ctx.moveTo(sunX - 26, horizonY);
  ctx.lineTo(sunX + 26, horizonY);
  ctx.lineTo(sunX + 190, H);
  ctx.lineTo(sunX - 190, H);
  ctx.closePath(); ctx.fill();
  return horizonY;
}

function poly(points, fill, stroke) {
  if (points.length < 3) return;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(points[0].sx, points[0].sy);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].sx, points[i].sy);
  ctx.closePath(); ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
}

function drawWorld() {
  const cam = { x: S.x, y: S.y, z: S.z, heading: S.heading, pitch: S.pitch };
  const drawables = [];

  for (const isle of ISLANDS) {
    const c = project(cam, isle.x, isle.y, 0, W, H);
    if (!c || c.fwd > 6500) continue;
    drawables.push({ fwd: c.fwd, draw: () => {
      const rim = [], top = [];
      for (let i = 0; i < 22; i++) {
        const a = i / 22 * Math.PI * 2;
        const wob = 1 + Math.sin(a * 3 + isle.x) * 0.09;
        const px = isle.x + Math.cos(a) * isle.r * wob, py = isle.y + Math.sin(a) * isle.r * wob;
        const p = project(cam, px, py, 0, W, H);
        if (p) rim.push(p);
        const q = project(cam, isle.x + Math.cos(a) * isle.r * 0.55 * wob,
          isle.y + Math.sin(a) * isle.r * 0.55 * wob, isle.h * 0.72, W, H);
        if (q) top.push(q);
      }
      poly(rim, "#e6cf9a");                       // sand rim
      const inner = rim.map(p => ({ sx: p.sx + (c.sx - p.sx) * 0.07, sy: p.sy + (c.sy - p.sy) * 0.07 - 3 * c.scale }));
      poly(inner, isle.tone);
      if (top.length > 5) poly(top, isle.peak ? "#5d8471" : "rgba(255,255,255,0.10)");
      if (isle.peak) {
        const apex = project(cam, isle.x, isle.y, isle.h + 60, W, H);
        const l = project(cam, isle.x - isle.r * 0.42, isle.y, isle.h * 0.3, W, H);
        const r = project(cam, isle.x + isle.r * 0.42, isle.y, isle.h * 0.3, W, H);
        if (apex && l && r) {
          poly([l, apex, r], "#4f7263");
          const sl = project(cam, isle.x - isle.r * 0.15, isle.y, isle.h * 0.86, W, H);
          const sr = project(cam, isle.x + isle.r * 0.15, isle.y, isle.h * 0.86, W, H);
          if (sl && sr) poly([sl, apex, sr], "#f4f7f2");
        }
      }
      if (isle.home) drawFieldsAndRunway(cam);
    }});
  }

  for (const tree of scatter.trees) {
    const p = project(cam, tree.x, tree.y, terrainHeightAt(tree.x, tree.y), W, H);
    if (!p || p.fwd > 2600 || p.scale < 0.02) continue;
    drawables.push({ fwd: p.fwd, draw: () => {
      const s = tree.s * p.scale;
      if (s < 1.6) return;
      ctx.fillStyle = tree.tone > 0.6 ? "#2c5c3a" : "#356b42";
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy - s * 2.1);
      ctx.lineTo(p.sx - s * 0.62, p.sy);
      ctx.lineTo(p.sx + s * 0.62, p.sy);
      ctx.closePath(); ctx.fill();
    }});
  }

  for (const house of scatter.houses) {
    const p = project(cam, house.x, house.y, terrainHeightAt(house.x, house.y), W, H);
    if (!p || p.fwd > 3000) continue;
    drawables.push({ fwd: p.fwd, draw: () => {
      const wpx = house.w * p.scale, hpx = house.h * p.scale;
      if (wpx < 2) return;
      ctx.fillStyle = house.wall;
      ctx.fillRect(p.sx - wpx / 2, p.sy - hpx, wpx, hpx);
      ctx.fillStyle = house.roof;
      ctx.beginPath();
      ctx.moveTo(p.sx - wpx * 0.62, p.sy - hpx);
      ctx.lineTo(p.sx, p.sy - hpx - wpx * 0.42);
      ctx.lineTo(p.sx + wpx * 0.62, p.sy - hpx);
      ctx.closePath(); ctx.fill();
      if (wpx > 9) {
        ctx.fillStyle = "#ffd97a";
        ctx.fillRect(p.sx - wpx * 0.28, p.sy - hpx * 0.62, wpx * 0.18, hpx * 0.3);
        ctx.fillRect(p.sx + wpx * 0.1, p.sy - hpx * 0.62, wpx * 0.18, hpx * 0.3);
      }
    }});
  }

  // lighthouse with its rotating beam
  const lp = project(cam, LIGHTHOUSE.x, LIGHTHOUSE.y, 0, W, H);
  if (lp && lp.fwd < 4200) drawables.push({ fwd: lp.fwd, draw: () => {
    const base = terrainHeightAt(LIGHTHOUSE.x, LIGHTHOUSE.y);
    const foot = project(cam, LIGHTHOUSE.x, LIGHTHOUSE.y, base, W, H);
    const top = project(cam, LIGHTHOUSE.x, LIGHTHOUSE.y, base + 78, W, H);
    if (!foot || !top) return;
    const wpx = Math.max(3, 15 * lp.scale);
    for (let i = 0; i < 5; i++) {
      const y1 = foot.sy + (top.sy - foot.sy) * i / 5;
      const y2 = foot.sy + (top.sy - foot.sy) * (i + 1) / 5;
      ctx.fillStyle = i % 2 ? "#f2e3c6" : "#c33d2a";
      ctx.fillRect(top.sx - wpx / 2 + i * 0.4, y2, wpx - i * 0.8, y1 - y2 + 1);
    }
    ctx.fillStyle = "#2b1c12";
    ctx.fillRect(top.sx - wpx * 0.42, top.sy - 8 * lp.scale, wpx * 0.84, 9 * lp.scale);
    const beamA = S.t * 0.55;
    const beam = ctx.createRadialGradient(top.sx, top.sy - 4, 2, top.sx, top.sy - 4, 240 * lp.scale + 30);
    beam.addColorStop(0, "rgba(255,240,190,0.85)");
    beam.addColorStop(1, "rgba(255,240,190,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(top.sx, top.sy - 4);
    ctx.lineTo(top.sx + Math.cos(beamA) * (300 * lp.scale + 40), top.sy - 4 + Math.sin(beamA) * 46 * lp.scale);
    ctx.lineTo(top.sx + Math.cos(beamA + 0.16) * (300 * lp.scale + 40), top.sy - 4 + Math.sin(beamA + 0.16) * 46 * lp.scale);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff3d0";
    ctx.beginPath(); ctx.arc(top.sx, top.sy - 4, Math.max(2.4, 6 * lp.scale), 0, Math.PI * 2); ctx.fill();
  }});

  for (const boat of scatter.boats) {
    const p = project(cam, boat.x, boat.y, 0, W, H);
    if (!p || p.fwd > 3200) continue;
    drawables.push({ fwd: p.fwd, draw: () => {
      const s = 26 * p.scale;
      if (s < 2.5) return;
      ctx.fillStyle = "#5a3a22";
      ctx.beginPath();
      ctx.moveTo(p.sx - s, p.sy); ctx.lineTo(p.sx + s, p.sy);
      ctx.lineTo(p.sx + s * 0.6, p.sy + s * 0.34); ctx.lineTo(p.sx - s * 0.6, p.sy + s * 0.34);
      ctx.closePath(); ctx.fill();
      if (boat.sail) {
        ctx.fillStyle = "#f6ecd8";
        ctx.beginPath();
        ctx.moveTo(p.sx, p.sy - s * 2.3);
        ctx.lineTo(p.sx, p.sy - 2);
        ctx.lineTo(p.sx + s * 0.95, p.sy - 2);
        ctx.closePath(); ctx.fill();
      }
    }});
  }

  // postal rings: the next one burns gold, the rest wait pale
  RINGS.forEach((ring, i) => {
    const p = project(cam, ring.x, ring.y, ring.z, W, H);
    if (!p || p.fwd > 5200) return;
    drawables.push({ fwd: p.fwd, draw: () => {
      const rx = ring.r * p.scale, ry = ring.r * p.scale * 0.94;
      const next = i === S.nextRing, done = i < S.nextRing;
      ctx.save();
      ctx.shadowColor = next ? "#ffb84d" : "transparent";
      ctx.shadowBlur = next ? 26 : 0;
      ctx.strokeStyle = done ? "rgba(125,216,125,0.5)" : next ? "#ffb84d" : "rgba(246,232,200,0.75)";
      ctx.lineWidth = Math.max(2.2, 3.4 * p.scale);
      ctx.beginPath(); ctx.ellipse(p.sx, p.sy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = next ? "#fff3d0" : "rgba(255,255,255,0.35)";
      ctx.lineWidth = Math.max(1, 1.2 * p.scale);
      ctx.beginPath(); ctx.ellipse(p.sx, p.sy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      // pennants around the hoop
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2 + S.t * (next ? 0.7 : 0.12);
        const fx = p.sx + Math.cos(a) * rx, fy = p.sy + Math.sin(a) * ry;
        ctx.fillStyle = k % 2 ? "#c33d2a" : "#f6e8c8";
        const fs = Math.min(20, Math.max(2.5, 6 * p.scale));
        ctx.beginPath();
        ctx.moveTo(fx, fy); ctx.lineTo(fx + fs, fy + fs * 0.4); ctx.lineTo(fx, fy + fs * 0.8);
        ctx.closePath(); ctx.fill();
      }
      if (next && rx > 26) {
        ctx.fillStyle = "#fff3d0";
        ctx.font = "700 17px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText(ring.name, p.sx, p.sy - ry - 14);
      }
      ctx.restore();
    }});
  });

  for (const cloud of scatter.clouds) {
    const p = project(cam, cloud.x, cloud.y, cloud.z, W, H);
    if (!p || p.fwd > 6000) continue;
    drawables.push({ fwd: p.fwd, draw: () => {
      const s = cloud.s * p.scale;
      if (s < 8) return;
      ctx.fillStyle = "rgba(255,240,222,0.82)";
      for (const [ox, oy, r] of [[0, 0, 1], [-0.7, 0.16, 0.66], [0.72, 0.14, 0.72], [0.2, -0.3, 0.6]]) {
        ctx.beginPath();
        ctx.ellipse(p.sx + ox * s, p.sy + oy * s * 0.4, s * r, s * r * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(232,176,126,0.35)";
      ctx.beginPath(); ctx.ellipse(p.sx, p.sy + s * 0.22, s * 0.92, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    }});
  }

  drawables.sort((a, b) => b.fwd - a.fwd);
  for (const d of drawables) d.draw();
}

function drawFieldsAndRunway(cam) {
  // patchwork fields around the strip
  const fields = [
    [-420, 4900, 300, 260, "#7fae56"], [300, 4850, 320, 300, "#c9a84c"],
    [-430, 5450, 320, 300, "#679c4e"], [320, 5500, 300, 280, "#8fbc62"],
    [-180, 5850, 380, 240, "#b5a04e"], [260, 4500, 300, 220, "#74a857"],
  ];
  for (const [fx, fy, fw, fh, tone] of fields) {
    const corners = [[fx, fy], [fx + fw, fy], [fx + fw, fy + fh], [fx, fy + fh]]
      .map(([x, y]) => project(cam, x, y, terrainHeightAt(x, y) + 1, W, H));
    if (corners.every(Boolean)) poly(corners, tone);
  }
  // the runway itself: dark strip, threshold bars, centreline, numbers
  const z = terrainHeightAt(RUNWAY.x, RUNWAY.y) + 1.5;
  const hw = RUNWAY.width / 2, hl = RUNWAY.length / 2;
  const corners = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]]
    .map(([dx, dy]) => project(cam, RUNWAY.x + dx, RUNWAY.y + dy, z, W, H));
  if (!corners.every(Boolean)) return;
  poly(corners, "#3a3a40", "#f6e8c8");
  const strip = (dx1, dy1, dx2, dy2, wdt, tone) => {
    const a = project(cam, RUNWAY.x + dx1, RUNWAY.y + dy1, z + 0.4, W, H);
    const b = project(cam, RUNWAY.x + dx2, RUNWAY.y + dy2, z + 0.4, W, H);
    if (!a || !b) return;
    ctx.strokeStyle = tone;
    ctx.lineWidth = Math.max(1, wdt * (a.scale + b.scale) / 2);
    ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
  };
  for (let i = 0; i < 6; i++) strip(-16 + i * 6.4, -hl + 14, -16 + i * 6.4, -hl + 74, 3.4, "#f6ecd8");
  for (let d = -hl + 120; d < hl - 40; d += 90) strip(0, d, 0, d + 44, 2.6, "#f6ecd8");
  strip(-hw + 2, -hl, -hw + 2, hl, 1.6, "#ffd97a");
  strip(hw - 2, -hl, hw - 2, hl, 1.6, "#ffd97a");
  // windsock + hangar + parked mail crates beside the threshold
  const sock = project(cam, RUNWAY.x + 70, RUNWAY.y - hl + 60, z, W, H);
  if (sock) {
    const top = project(cam, RUNWAY.x + 70, RUNWAY.y - hl + 60, z + 26, W, H);
    ctx.strokeStyle = "#e8e2d2"; ctx.lineWidth = Math.max(1.4, 2.4 * sock.scale);
    ctx.beginPath(); ctx.moveTo(sock.sx, sock.sy); ctx.lineTo(top.sx, top.sy); ctx.stroke();
    ctx.fillStyle = "#ff7a3c";
    const sway = Math.sin(S.t * 3.2) * 4 * sock.scale;
    ctx.beginPath();
    ctx.moveTo(top.sx, top.sy);
    ctx.lineTo(top.sx + 30 * sock.scale + sway, top.sy + 4 * sock.scale);
    ctx.lineTo(top.sx, top.sy + 9 * sock.scale);
    ctx.closePath(); ctx.fill();
  }
  const hangar = project(cam, RUNWAY.x - 150, RUNWAY.y - hl + 130, z, W, H);
  if (hangar) {
    const wpx = 120 * hangar.scale, hpx = 44 * hangar.scale;
    ctx.fillStyle = "#7a4a34";
    ctx.fillRect(hangar.sx - wpx / 2, hangar.sy - hpx, wpx, hpx);
    ctx.fillStyle = "#5a3a28";
    ctx.beginPath();
    ctx.moveTo(hangar.sx - wpx * 0.56, hangar.sy - hpx);
    ctx.quadraticCurveTo(hangar.sx, hangar.sy - hpx * 1.75, hangar.sx + wpx * 0.56, hangar.sy - hpx);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2b1c12";
    ctx.fillRect(hangar.sx - wpx * 0.3, hangar.sy - hpx * 0.82, wpx * 0.6, hpx * 0.82);
  }
}

function objectiveText() {
  const ring = RINGS[S.nextRing];
  if (ring) {
    const d = Math.round(Math.hypot(ring.x - S.x, ring.y - S.y));
    return { label: "◎ " + ring.name, dist: d + " m · ring " + (S.nextRing + 1) + " of " + RINGS.length };
  }
  const dd = Math.round(Math.hypot(RUNWAY.x - S.x, (RUNWAY.y - 300) - S.y));
  return { label: "▦ Land on Lantern Isle", dist: dd + " m · gear down, gentle sink" };
}

function render() {
  ctx.save();
  if (S.shake > 0.02) {
    ctx.translate((Math.random() - 0.5) * S.shake * 7, (Math.random() - 0.5) * S.shake * 7);
  }
  drawSky();
  drawWorld();
  // gulls wheeling near the harbour
  ctx.strokeStyle = "rgba(43,28,18,0.75)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const gx = W * 0.5 + Math.sin(S.t * 0.24 + i * 1.7) * W * 0.3;
    const gy = H * 0.3 + Math.sin(S.t * 0.8 + i * 2.4) * 26 + i * 9;
    const flap = Math.sin(S.t * 9 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 11, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 4, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 4, gx + 11, gy + flap);
    ctx.stroke();
  }
  if (S.camera === "chase") {
    drawAircraft(ctx, W / 2, H * 0.62, Math.min(1.25, W / 1150), S.roll, S.pitch, S.prop, S.gearDown, S.t);
  } else {
    drawCockpitFrame(ctx, W, H, S.roll, S.t);
  }
  ctx.restore();

  if (S.mode === "flying" || S.mode === "result") {
    const obj = objectiveText();
    const view = {
      speedKt: S.speed * 1.94, altFt: Math.max(0, (S.z - terrainHeightAt(S.x, S.y)) * 3.28),
      headingDeg: headingDeg(), pitch: S.pitch, roll: S.roll, fuel: S.fuel,
      damage: S.damage, throttle: S.throttle, stalled: S.stalled,
      gearDown: S.gearDown, flaps: S.flaps, wind: S.wind, vsi: S.vsi,
      objective: obj.label, objectiveDist: obj.dist,
    };
    drawFlightTapes(ctx, W, H, view);
    drawInstrumentPanel(ctx, W, H, view);
    if (S.messageT > 0 && S.message) {
      ctx.font = "700 22px Georgia, serif";
      ctx.textAlign = "center";
      const tw = ctx.measureText(S.message).width + 44;
      ctx.fillStyle = "rgba(20,14,8,0.62)";
      ctx.beginPath(); ctx.roundRect((W - tw) / 2, 66, tw, 42, 11); ctx.fill();
      ctx.strokeStyle = "rgba(201,151,79,0.85)"; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = "#fff3d0";
      ctx.fillText(S.message, W / 2, 94);
    }
    if (S.stalled) {
      ctx.font = "700 30px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillStyle = Math.floor(S.t * 3) % 2 ? "#ff5a3c" : "#fff3d0";
      ctx.fillText("STALL — NOSE DOWN, POWER UP", W / 2, H * 0.24);
    }
  }
}

// ------------------------------------------------------------------- input
window.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (S.mode !== "flying") return;
  if (e.code === "KeyC") S.camera = S.camera === "chase" ? "cockpit" : "chase";
  if (e.code === "KeyG") { S.gearDown = !S.gearDown; S.message = S.gearDown ? "Gear down" : "Gear up — cleaner, faster"; S.messageT = 2; }
  if (e.code === "KeyF") { S.flaps = !S.flaps; S.message = S.flaps ? "Flaps down — slow and steady" : "Flaps up"; S.messageT = 2; }
  if (e.code === "KeyM") { audio.muted = !audio.muted; S.message = audio.muted ? "Sound off" : "Sound on"; S.messageT = 2; }
  if (e.code === "KeyR") resetSortie(S.mission);
});
window.addEventListener("keyup", (e) => { keys[e.code] = false; });
canvas.addEventListener("mousemove", (e) => {
  if (e.buttons) {
    mouseSteer = { x: (e.clientX / W - 0.5) * 2, y: (e.clientY / H - 0.5) * 2 };
  }
});
window.addEventListener("mouseup", () => { mouseSteer = null; });
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  S.throttle = Math.max(0, Math.min(1, S.throttle - Math.sign(e.deltaY) * 0.07));
}, { passive: false });

document.querySelectorAll("[data-mission]").forEach((btn) => {
  btn.addEventListener("click", () => resetSortie(MISSIONS[Number(btn.dataset.mission)]));
});
document.getElementById("flyAgain").addEventListener("click", () => resetSortie(S.mission));
document.getElementById("toTitle").addEventListener("click", () => {
  S.mode = "title";
  document.getElementById("resultScreen").classList.add("hidden");
  document.getElementById("titleScreen").classList.remove("hidden");
});

// Screenshot staging: ?shot=title|ring|cockpit|runway parks the Emberwing in
// a composed frame of the real game for the dossier.
if (shotMode) {
  const stage = (x, y, z, heading, pitch, roll, camera, nextRing, hit) => {
    Object.assign(S, {
      mode: "flying", x, y, z, heading, pitch, roll, camera,
      nextRing, ringsHit: hit, speed: 43, throttle: 0.78, fuel: 82,
      damage: 0, gearDown: true, flaps: false, message: "", messageT: 0, t: 4.2,
    });
    document.getElementById("titleScreen").classList.add("hidden");
  };
  if (shotMode === "ring") stage(-185, 1040, 248, -0.04, 0.03, -0.14, "chase", 1, 1);
  else if (shotMode === "cockpit") stage(175, 1800, 172, 0.05, 0.0, 0.08, "cockpit", 2, 2);
  else if (shotMode === "runway") stage(8, 4560, 118, 0, -0.06, 0.03, "chase", 6, 6);
  else if (shotMode === "title") {
    stage(-60, 250, 215, 0.04, 0.02, -0.1, "chase", 0, 0);
    S.mode = "title";
    document.getElementById("titleScreen").classList.remove("hidden");
  }
  S.message = shotMode === "ring" ? "Gullwing Arch threaded!  1 of 6" : "";
  S.messageT = shotMode === "ring" ? 9 : 0;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode || params.get("live")) step(dt);
  else { S.t += dt * 0.25; S.prop += dt * 30; }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__emberwing = { S, resetSortie, MISSIONS };
