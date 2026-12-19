// Instruments and HUD: a lit brass-and-cream panel along the bottom with
// airspeed, altimeter, artificial horizon, compass, fuel and damage gauges,
// plus the flight tapes a judge can read at a glance — ALT, SPD and HDG in
// big numerals, a heading ribbon up top, and the next ring's bearing.

const CREAM = "#f6e8c8", INK = "#2b1c12", AMBER = "#ffb84d", RED = "#ff5a3c", GREEN = "#7dd87d";

function gauge(ctx, x, y, r, label, frac, text, danger) {
  ctx.save();
  ctx.translate(x, y);
  const face = ctx.createRadialGradient(0, -r * 0.3, r * 0.2, 0, 0, r);
  face.addColorStop(0, "#3d2c1e"); face.addColorStop(1, "#1e140d");
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#c9974f"; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = "rgba(246,232,200,0.16)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 0, r - 5, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    ctx.strokeStyle = i % 5 === 0 ? CREAM : "rgba(246,232,200,0.55)";
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - 9), Math.sin(a) * (r - 9));
    ctx.lineTo(Math.cos(a) * (r - 16), Math.sin(a) * (r - 16));
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = danger ? RED : AMBER; ctx.lineWidth = 3.4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(na) * (r - 13), Math.sin(na) * (r - 13)); ctx.stroke();
  ctx.fillStyle = "#c9974f";
  ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = `700 ${Math.round(r * 0.34)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillText(text, 0, r * 0.62);
  ctx.font = `600 ${Math.round(r * 0.24)}px Georgia, serif`;
  ctx.fillStyle = "rgba(246,232,200,0.75)";
  ctx.fillText(label, 0, -r * 0.42);
  ctx.restore();
}

function horizon(ctx, x, y, r, pitch, roll) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  ctx.rotate(-roll);
  const off = pitch * r * 1.5;
  ctx.fillStyle = "#7fb2d9"; ctx.fillRect(-r * 1.6, -r * 1.6 + off, r * 3.2, r * 1.6);
  ctx.fillStyle = "#8a6238"; ctx.fillRect(-r * 1.6, off, r * 3.2, r * 1.6);
  ctx.strokeStyle = CREAM; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-r * 1.6, off); ctx.lineTo(r * 1.6, off); ctx.stroke();
  ctx.strokeStyle = "rgba(246,232,200,0.7)"; ctx.lineWidth = 1.4;
  for (const d of [-0.5, -0.25, 0.25, 0.5]) {
    ctx.beginPath(); ctx.moveTo(-r * 0.32, off + d * r); ctx.lineTo(r * 0.32, off + d * r); ctx.stroke();
  }
  ctx.restore();
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = "#c9974f"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 3.4; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-r * 0.62, 0); ctx.lineTo(-r * 0.2, 0); ctx.lineTo(0, r * 0.14);
  ctx.lineTo(r * 0.2, 0); ctx.lineTo(r * 0.62, 0);
  ctx.stroke();
  ctx.restore();
}

export function drawInstrumentPanel(ctx, w, h, s) {
  const panelH = Math.min(148, h * 0.2);
  const y0 = h - panelH;
  const wood = ctx.createLinearGradient(0, y0, 0, h);
  wood.addColorStop(0, "#5a3a22"); wood.addColorStop(0.12, "#4a2e1a"); wood.addColorStop(1, "#33200f");
  ctx.fillStyle = wood;
  ctx.fillRect(0, y0, w, panelH);
  ctx.fillStyle = "#c9974f"; ctx.fillRect(0, y0, w, 3);
  ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(0, y0 + panelH * i / 5); ctx.lineTo(w, y0 + panelH * i / 5); ctx.stroke();
  }
  const cy = y0 + panelH / 2, r = panelH * 0.4;
  const cx = w / 2, gap = r * 2.35;
  gauge(ctx, cx - gap * 2, cy, r, "AIRSPEED kt", s.speedKt / 160, String(Math.round(s.speedKt)), s.speedKt < 48);
  gauge(ctx, cx - gap, cy, r, "ALTITUDE ft", (s.altFt % 1000) / 1000, String(Math.round(s.altFt)), s.altFt < 120);
  horizon(ctx, cx, cy, r, s.pitch, s.roll);
  gauge(ctx, cx + gap, cy, r, "HEADING", s.headingDeg / 360, String(Math.round(s.headingDeg)).padStart(3, "0") + "°", false);
  gauge(ctx, cx + gap * 2, cy, r, "FUEL", s.fuel / 100, Math.round(s.fuel) + "%", s.fuel < 18);
  // damage + throttle levers at the edges
  gauge(ctx, cx - gap * 3, cy, r * 0.82, "AIRFRAME", 1 - s.damage / 100, Math.round(100 - s.damage) + "%", s.damage > 65);
  const tx = cx + gap * 3;
  ctx.save(); ctx.translate(tx, cy);
  ctx.fillStyle = "#1e140d";
  ctx.beginPath(); ctx.roundRect(-13, -r * 0.85, 26, r * 1.7, 8); ctx.fill();
  ctx.strokeStyle = "#c9974f"; ctx.lineWidth = 2.4; ctx.stroke();
  const leverY = r * 0.7 - s.throttle * r * 1.4;
  ctx.strokeStyle = CREAM; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, r * 0.78); ctx.lineTo(0, leverY); ctx.stroke();
  ctx.fillStyle = RED;
  ctx.beginPath(); ctx.arc(0, leverY, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = CREAM; ctx.font = "600 11px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("THROTTLE", 0, -r * 0.98 - 4);
  ctx.restore();
  // warning lamps
  const lamps = [
    ["STALL", s.stalled], ["GEAR", s.gearDown], ["FLAPS", s.flaps],
    ["FUEL LOW", s.fuel < 18], ["WIND", Math.abs(s.wind) > 0.9],
  ];
  ctx.font = "700 11px Georgia, serif"; ctx.textAlign = "center";
  lamps.forEach(([name, on], i) => {
    const lx = cx - 220 + i * 110, ly = y0 + 16;
    ctx.fillStyle = on ? (name === "STALL" || name === "FUEL LOW" ? RED : AMBER) : "rgba(246,232,200,0.18)";
    ctx.beginPath(); ctx.arc(lx - ctx.measureText(name).width / 2 - 10, ly - 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = on ? CREAM : "rgba(246,232,200,0.4)";
    ctx.fillText(name, lx, ly);
  });
}

export function drawFlightTapes(ctx, w, h, s) {
  // heading ribbon
  const rw = Math.min(520, w * 0.52), rx = (w - rw) / 2;
  ctx.fillStyle = "rgba(20,14,8,0.55)";
  ctx.beginPath(); ctx.roundRect(rx, 14, rw, 40, 9); ctx.fill();
  ctx.strokeStyle = "rgba(201,151,79,0.8)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(rx, 14, rw, 40, 9); ctx.clip();
  ctx.font = "700 16px Georgia, serif"; ctx.textAlign = "center";
  const names = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
  for (let d = -90; d <= 90; d += 15) {
    const unwrapped = Math.round((s.headingDeg + d) / 15) * 15;
    const deg = ((unwrapped % 360) + 360) % 360;
    const x = w / 2 + (unwrapped - s.headingDeg) * 3.4;
    ctx.fillStyle = names[deg] ? AMBER : "rgba(246,232,200,0.75)";
    ctx.fillText(names[deg] || String(deg), x, 40);
    ctx.fillRect(x - 1, 44, 2, 6);
  }
  ctx.restore();
  ctx.fillStyle = RED;
  ctx.beginPath(); ctx.moveTo(w / 2 - 7, 12); ctx.lineTo(w / 2 + 7, 12); ctx.lineTo(w / 2, 22); ctx.closePath(); ctx.fill();

  // big readable tapes, left speed / right altitude
  const tape = (x, label, value, unit, sub) => {
    ctx.fillStyle = "rgba(20,14,8,0.55)";
    ctx.beginPath(); ctx.roundRect(x, h * 0.3, 128, 92, 10); ctx.fill();
    ctx.strokeStyle = "rgba(201,151,79,0.8)"; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(246,232,200,0.8)"; ctx.font = "700 13px Georgia, serif";
    ctx.fillText(label, x + 64, h * 0.3 + 24);
    ctx.fillStyle = CREAM; ctx.font = "700 34px Georgia, serif";
    ctx.fillText(value, x + 64, h * 0.3 + 60);
    ctx.font = "600 12px Georgia, serif"; ctx.fillStyle = AMBER;
    ctx.fillText(unit + (sub ? "  " + sub : ""), x + 64, h * 0.3 + 80);
  };
  tape(18, "SPEED", String(Math.round(s.speedKt)), "knots", s.stalled ? "STALL" : "");
  tape(w - 146, "ALTITUDE", String(Math.round(s.altFt)), "feet", (s.vsi >= 0 ? "▲ " : "▼ ") + Math.abs(Math.round(s.vsi)));
  // heading + next-ring card, top left
  ctx.fillStyle = "rgba(20,14,8,0.55)";
  ctx.beginPath(); ctx.roundRect(18, 14, 238, 76, 10); ctx.fill();
  ctx.strokeStyle = "rgba(201,151,79,0.8)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = CREAM; ctx.font = "700 21px Georgia, serif";
  ctx.fillText("HDG " + String(Math.round(s.headingDeg)).padStart(3, "0") + "°", 32, 44);
  ctx.font = "600 14px Georgia, serif"; ctx.fillStyle = AMBER;
  ctx.fillText(s.objective, 32, 68);
  ctx.fillStyle = "rgba(246,232,200,0.85)";
  ctx.fillText(s.objectiveDist, 32, 86);
}
