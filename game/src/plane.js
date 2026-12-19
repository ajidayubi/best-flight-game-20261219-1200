// The Emberwing herself: a canvas-drawn dawn-red biplane seen from behind in
// chase view — twin wings with struts and rigging, a spinning prop disc, a
// striped tail, fixed gear with spats, and the pilot's scarf streaming. In
// cockpit view the same drawing becomes the nose, coaming and wing roots
// framing the instrument panel.

function wing(ctx, x, y, w, h, tone, edge) {
  ctx.fillStyle = tone;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.quadraticCurveTo(x - w / 2 + 6, y - h, x - w / 4, y - h);
  ctx.lineTo(x + w / 4, y - h);
  ctx.quadraticCurveTo(x + w / 2 - 6, y - h, x + w / 2, y);
  ctx.quadraticCurveTo(x + w / 2 - 8, y + h * 0.8, x + w / 4, y + h * 0.8);
  ctx.lineTo(x - w / 4, y + h * 0.8);
  ctx.quadraticCurveTo(x - w / 2 + 8, y + h * 0.8, x - w / 2, y);
  ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 1.6; ctx.stroke();
  // rib stitching
  ctx.strokeStyle = "rgba(90,30,20,0.35)"; ctx.lineWidth = 1;
  for (let i = -4; i <= 4; i++) {
    if (!i) continue;
    ctx.beginPath();
    ctx.moveTo(x + i * w / 10, y - h + 2);
    ctx.lineTo(x + i * w / 10, y + h * 0.8 - 2);
    ctx.stroke();
  }
  // cream roundels near the tips
  for (const s of [-1, 1]) {
    ctx.fillStyle = "#f6e8c8";
    ctx.beginPath(); ctx.ellipse(x + s * w * 0.38, y - h * 0.1, w * 0.055, h * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c33d2a";
    ctx.beginPath(); ctx.ellipse(x + s * w * 0.38, y - h * 0.1, w * 0.03, h * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawAircraft(ctx, cx, cy, s, roll, pitch, propAngle, gearDown, t) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(roll);
  const bob = Math.sin(t * 7) * 1.6 * s;
  ctx.translate(0, bob - pitch * 26 * s);
  ctx.scale(s, s);

  // tail feathers first, behind everything
  ctx.fillStyle = "#a83224";
  ctx.beginPath();
  ctx.moveTo(-58, 26); ctx.lineTo(58, 26); ctx.lineTo(44, 40); ctx.lineTo(-44, 40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f6e8c8";
  ctx.fillRect(-58, 30, 116, 4);
  // fin with cream stripes
  ctx.fillStyle = "#c33d2a";
  ctx.beginPath();
  ctx.moveTo(-7, 34); ctx.quadraticCurveTo(-9, -6, 0, -20);
  ctx.quadraticCurveTo(9, -6, 7, 34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f6e8c8";
  ctx.fillRect(-6.5, 2, 13, 5); ctx.fillRect(-7, 14, 14, 5);

  // fuselage: a tapered teardrop from tail to cowling
  const body = ctx.createLinearGradient(0, -30, 0, 46);
  body.addColorStop(0, "#e0583a"); body.addColorStop(0.55, "#c33d2a"); body.addColorStop(1, "#8e2a1e");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.quadraticCurveTo(-17, 30, -19, 2);
  ctx.quadraticCurveTo(-20, -24, -11, -34);
  ctx.quadraticCurveTo(0, -40, 11, -34);
  ctx.quadraticCurveTo(20, -24, 19, 2);
  ctx.quadraticCurveTo(17, 30, 0, 44);
  ctx.fill();
  ctx.strokeStyle = "rgba(70,18,10,0.55)"; ctx.lineWidth = 1.4; ctx.stroke();
  // cream cheatline
  ctx.strokeStyle = "#f6e8c8"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-17, 12); ctx.quadraticCurveTo(0, 20, 17, 12); ctx.stroke();

  // open cockpit, pilot, streaming scarf
  ctx.fillStyle = "#4a2c1c";
  ctx.beginPath(); ctx.ellipse(0, 6, 10.5, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#6b4226";
  ctx.beginPath(); ctx.ellipse(0, 4, 8.5, 10.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e8b98a"; // face
  ctx.beginPath(); ctx.arc(0, 0, 6.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7a4a2a"; // leather helmet
  ctx.beginPath(); ctx.arc(0, -1.6, 6.6, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(-6.6, -2.4, 13.2, 3);
  ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(3, 5);
  ctx.quadraticCurveTo(14 + Math.sin(t * 11) * 3, 16, 10 + Math.sin(t * 9 + 1) * 5, 30);
  ctx.stroke();

  // lower wing, then struts and rigging, then the upper wing
  wing(ctx, 0, 16, 252, 13, "#d94f33", "rgba(90,25,15,0.7)");
  ctx.strokeStyle = "#5a3a22"; ctx.lineWidth = 3;
  for (const sgn of [-1, 1]) {
    for (const fx of [0.24, 0.42]) {
      ctx.beginPath();
      ctx.moveTo(sgn * 252 * fx, 10);
      ctx.lineTo(sgn * 292 * fx, -34);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = "rgba(40,30,25,0.5)"; ctx.lineWidth = 1;
  for (const sgn of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sgn * 60, 10); ctx.lineTo(sgn * 123, -34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sgn * 106, 10); ctx.lineTo(sgn * 70, -34); ctx.stroke();
  }
  wing(ctx, 0, -38, 292, 15, "#e0583a", "rgba(90,25,15,0.7)");

  // cabane struts to the fuselage
  ctx.strokeStyle = "#5a3a22"; ctx.lineWidth = 3;
  for (const sgn of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sgn * 12, -16); ctx.lineTo(sgn * 26, -36); ctx.stroke();
  }

  // fixed gear with cream spats
  if (gearDown) {
    ctx.strokeStyle = "#4a3320"; ctx.lineWidth = 4;
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sgn * 10, 30); ctx.lineTo(sgn * 34, 58); ctx.stroke();
      ctx.fillStyle = "#f6e8c8";
      ctx.beginPath(); ctx.ellipse(sgn * 36, 62, 9, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(90,25,15,0.6)"; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = "#2c2c30";
      ctx.beginPath(); ctx.ellipse(sgn * 36, 70, 6, 8, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = "#4a3320"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-34, 58); ctx.lineTo(34, 58); ctx.stroke();
  }

  // prop disc ahead of the cowling, seen edge-on from behind as a shimmer
  ctx.save();
  ctx.translate(0, -38);
  ctx.fillStyle = "rgba(240,230,210,0.16)";
  ctx.beginPath(); ctx.ellipse(0, 0, 64, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(Math.sin(propAngle) * 0.06);
  ctx.fillStyle = "rgba(90,58,34,0.75)";
  ctx.beginPath(); ctx.ellipse(0, 0, 62, 3.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.restore();
}

// Cockpit framing: coaming, nose and the lower wing roots, leaving the
// middle of the screen to the instrument panel drawn by the HUD.
export function drawCockpitFrame(ctx, w, h, roll, t) {
  ctx.save();
  ctx.translate(w / 2, h);
  ctx.rotate(roll * 0.55);
  const s = w / 900;
  ctx.scale(s, s);
  // lower wing roots sweeping in from the corners
  for (const sgn of [-1, 1]) {
    const g = ctx.createLinearGradient(0, -150, 0, 0);
    g.addColorStop(0, "#d94f33"); g.addColorStop(1, "#9c3120");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(sgn * 470, -40);
    ctx.lineTo(sgn * 150, -118);
    ctx.lineTo(sgn * 118, -64);
    ctx.lineTo(sgn * 470, 30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(90,25,15,0.6)"; ctx.lineWidth = 2; ctx.stroke();
  }
  // nose and cowling
  const nose = ctx.createLinearGradient(0, -230, 0, -60);
  nose.addColorStop(0, "#e0583a"); nose.addColorStop(1, "#a83224");
  ctx.fillStyle = nose;
  ctx.beginPath();
  ctx.moveTo(-86, -52);
  ctx.quadraticCurveTo(-78, -196, -34, -224);
  ctx.quadraticCurveTo(0, -236, 34, -224);
  ctx.quadraticCurveTo(78, -196, 86, -52);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(70,18,10,0.55)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#f6e8c8";
  ctx.fillRect(-3, -228, 6, 150);
  // windscreen posts
  ctx.strokeStyle = "rgba(60,40,26,0.9)"; ctx.lineWidth = 7; ctx.lineCap = "round";
  for (const sgn of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sgn * 118, -64); ctx.lineTo(sgn * 92, -252); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-92, -252); ctx.quadraticCurveTo(0, -272, 92, -252); ctx.stroke();
  // gunsight ring
  ctx.strokeStyle = "rgba(246,232,200,0.85)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, -292 + Math.sin(t * 7) * 1.5, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-17, -292); ctx.lineTo(17, -292);
  ctx.moveTo(0, -309); ctx.lineTo(0, -275);
  ctx.stroke();
  ctx.restore();
}
