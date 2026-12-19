// render.js — everything the pilot sees outside the cockpit glass:
// sunset sky, sea, islands, storm cells, target rings, the runway and the
// mail plane itself in chase view. Pure canvas drawing, no assets.

import { clamp, lerp } from "./input.js";

const W = 1280;
const H = 720;
const HORIZON = 330;

// Project a world point (x right, y altitude, z ahead, all metres relative
// to the plane) to screen space. Returns null behind the camera.
export function project(state, x, y, z) {
  const dz = z - state.z;
  if (dz < 12) return null;
  const scale = 620 / dz;
  return {
    x: W / 2 + (x - state.x) * scale - state.bank * 60,
    y: HORIZON - (y - state.altitude) * scale + state.pitchView * 90,
    scale,
    dz,
  };
}

export function drawScene(ctx, state, time) {
  drawSky(ctx, state, time);
  drawSeaAndIslands(ctx, state, time);
  drawStormCells(ctx, state, time);
  drawRunway(ctx, state, time);
  drawRings(ctx, state, time);
  drawPlane(ctx, state, time);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,240,200,${state.flash * 0.35})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawSky(ctx, state, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  sky.addColorStop(0, "#2e4a7d");
  sky.addColorStop(0.42, "#7d7fb8");
  sky.addColorStop(0.72, "#e88ca0");
  sky.addColorStop(1, "#ffc98a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, HORIZON + 60);

  // Low sun with a warm halo, slightly right of the route.
  const sunX = W * 0.68 - state.bank * 40;
  const sunY = HORIZON - 74;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 240);
  halo.addColorStop(0, "rgba(255,236,180,0.95)");
  halo.addColorStop(0.25, "rgba(255,190,110,0.45)");
  halo.addColorStop(1, "rgba(255,170,100,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Layered clouds drifting past at two parallax depths.
  for (let layer = 0; layer < 2; layer++) {
    ctx.fillStyle = layer === 0 ? "rgba(255,205,190,0.55)" : "rgba(255,235,220,0.8)";
    for (let i = 0; i < 9; i++) {
      const seed = i * 173 + layer * 61;
      const drift = ((seed * 7 + time * (layer ? 9 : 4) + state.z * (layer ? 0.05 : 0.02)) % 1500) - 120;
      const cy = 46 + ((seed * 13) % 190) + layer * 26;
      const cw = 90 + ((seed * 29) % 130);
      cloudPuff(ctx, drift, cy, cw, cw * 0.24);
    }
  }

  // Distant volcanic island silhouettes on the horizon.
  ctx.fillStyle = "rgba(74,64,110,0.75)";
  islandSilhouette(ctx, 120 - state.bank * 30, HORIZON + 4, 340, 92);
  islandSilhouette(ctx, 1010 - state.bank * 30, HORIZON + 4, 420, 118);
  ctx.fillStyle = "rgba(52,48,92,0.85)";
  islandSilhouette(ctx, 620 - state.bank * 46, HORIZON + 6, 300, 58);
}

function cloudPuff(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
  ctx.ellipse(x - w * 0.28, y + h * 0.16, w * 0.32, h * 0.42, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.3, y + h * 0.14, w * 0.34, h * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();
}

function islandSilhouette(ctx, cx, baseY, w, h) {
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, baseY);
  ctx.quadraticCurveTo(cx - w * 0.18, baseY - h * 0.72, cx, baseY - h);
  ctx.quadraticCurveTo(cx + w * 0.2, baseY - h * 0.66, cx + w / 2, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawSeaAndIslands(ctx, state, time) {
  const sea = ctx.createLinearGradient(0, HORIZON, 0, H);
  sea.addColorStop(0, "#e9a37e");
  sea.addColorStop(0.14, "#7d8fb8");
  sea.addColorStop(0.45, "#2e6b8f");
  sea.addColorStop(1, "#17456b");
  ctx.fillStyle = sea;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Sun glitter path on the water.
  ctx.fillStyle = "rgba(255,214,150,0.35)";
  for (let i = 0; i < 46; i++) {
    const row = i / 46;
    const y = HORIZON + 8 + row * row * 330;
    const wobble = Math.sin(time * 2.2 + i * 1.7) * (6 + row * 42);
    const width = 26 + row * 210 + Math.sin(i * 3.1) * 18;
    ctx.fillRect(W * 0.68 + wobble - width / 2, y, width, 2.4);
  }

  // Perspective swell lines rushing underneath, speed made visible.
  ctx.strokeStyle = "rgba(220,240,255,0.20)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const frac = ((i / 14 + (state.z % 420) / 420 / 14) % 1);
    const y = HORIZON + 14 + frac * frac * 380;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(W / 2, y + 8 + frac * 22, W, y);
    ctx.stroke();
  }

  // Green islands with pale beaches sliding past on both sides.
  for (let i = 0; i < 8; i++) {
    const spacing = 1150;
    const iz = Math.floor(state.z / spacing) * spacing + i * spacing + 700;
    const side = i % 2 === 0 ? -1 : 1;
    const ix = side * (620 + ((i * 211) % 420));
    const p = project(state, ix, 0, iz);
    if (!p || p.dz > 5200) continue;
    const w = 560 * p.scale;
    const h = 120 * p.scale;
    if (w < 8) continue;
    ctx.fillStyle = "#e8d9a8";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, w * 0.56, h * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    const green = ctx.createLinearGradient(0, p.y - h, 0, p.y);
    green.addColorStop(0, "#4d9a5f");
    green.addColorStop(1, "#256b45");
    ctx.fillStyle = green;
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, p.y);
    ctx.quadraticCurveTo(p.x - w * 0.2, p.y - h * 0.9, p.x, p.y - h);
    ctx.quadraticCurveTo(p.x + w * 0.24, p.y - h * 0.8, p.x + w / 2, p.y);
    ctx.closePath();
    ctx.fill();
    // Palm crowns as dark starbursts.
    ctx.strokeStyle = "rgba(18,70,42,0.9)";
    ctx.lineWidth = Math.max(1, 3 * p.scale);
    for (let palm = 0; palm < 4; palm++) {
      const px = p.x + (palm - 1.5) * w * 0.17;
      const py = p.y - h * (0.42 + (palm % 2) * 0.2);
      for (let frond = 0; frond < 5; frond++) {
        const angle = Math.PI * (0.12 + frond * 0.19);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(angle) * 26 * p.scale, py - Math.sin(angle) * 20 * p.scale);
        ctx.stroke();
      }
    }
  }
}

function drawStormCells(ctx, state, time) {
  for (const cell of state.storms) {
    const p = project(state, cell.x, cell.y, cell.z);
    if (!p || p.dz > 4200) continue;
    const r = cell.radius * p.scale;
    if (r < 6) continue;
    const body = ctx.createRadialGradient(p.x, p.y - r * 0.3, r * 0.1, p.x, p.y, r);
    body.addColorStop(0, "rgba(70,76,105,0.92)");
    body.addColorStop(0.7, "rgba(48,52,80,0.88)");
    body.addColorStop(1, "rgba(40,44,70,0)");
    ctx.fillStyle = body;
    cloudPuff(ctx, p.x, p.y, r * 2.1, r * 1.25);
    // Rain shaft under the cell.
    ctx.fillStyle = "rgba(150,180,220,0.20)";
    ctx.beginPath();
    ctx.moveTo(p.x - r * 0.55, p.y + r * 0.32);
    ctx.lineTo(p.x + r * 0.55, p.y + r * 0.32);
    ctx.lineTo(p.x + r * 0.85, p.y + r * 1.7);
    ctx.lineTo(p.x - r * 0.25, p.y + r * 1.7);
    ctx.closePath();
    ctx.fill();
    // Occasional lightning fork, deterministic by time slice.
    if (Math.sin(time * 7 + cell.z) > 0.965) {
      ctx.strokeStyle = "rgba(255,250,190,0.95)";
      ctx.lineWidth = Math.max(1.5, 3 * p.scale);
      ctx.beginPath();
      let lx = p.x;
      let ly = p.y + r * 0.2;
      ctx.moveTo(lx, ly);
      for (let step = 0; step < 4; step++) {
        lx += (step % 2 === 0 ? 1 : -1) * r * 0.16;
        ly += r * 0.34;
        ctx.lineTo(lx, ly);
      }
      ctx.stroke();
    }
  }
}

function drawRunway(ctx, state, time) {
  const z0 = state.mission.runwayZ;
  const near = project(state, 0, 0, z0);
  const far = project(state, 0, 0, z0 + 1500);
  if (!near || !far || near.dz > 6000) return;
  const halfNear = 46 * near.scale;
  const halfFar = 46 * far.scale;

  // Island apron the strip sits on.
  ctx.fillStyle = "#2c7a4c";
  ctx.beginPath();
  ctx.moveTo(near.x - halfNear * 3.4, near.y + 26 * near.scale);
  ctx.lineTo(far.x - halfFar * 3.4, far.y);
  ctx.lineTo(far.x + halfFar * 3.4, far.y);
  ctx.lineTo(near.x + halfNear * 3.4, near.y + 26 * near.scale);
  ctx.closePath();
  ctx.fill();

  // Asphalt, threshold bars and centreline dashes.
  ctx.fillStyle = "#333a44";
  ctx.beginPath();
  ctx.moveTo(near.x - halfNear, near.y);
  ctx.lineTo(far.x - halfFar, far.y);
  ctx.lineTo(far.x + halfFar, far.y);
  ctx.lineTo(near.x + halfNear, near.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f4f6f8";
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const bx = near.x + i * halfNear * 0.24;
    ctx.fillRect(bx - halfNear * 0.055, near.y - 3, halfNear * 0.11, Math.max(2, 26 * near.scale));
  }
  for (let i = 0; i < 9; i++) {
    const a = project(state, 0, 0, z0 + 140 + i * 150);
    const b = project(state, 0, 0, z0 + 220 + i * 150);
    if (!a || !b) continue;
    ctx.fillRect(a.x - 3 * a.scale, b.y, 6 * a.scale, Math.max(1.5, a.y - b.y));
  }

  // Edge lights, lit and twinkling, plus a green threshold row.
  for (let i = 0; i <= 10; i++) {
    const p = project(state, 0, 0, z0 + i * 150);
    if (!p) continue;
    const half = 52 * p.scale;
    const twinkle = 0.65 + 0.35 * Math.sin(time * 5 + i);
    ctx.fillStyle = i === 0 ? "#57ff9a" : `rgba(255,214,120,${twinkle})`;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(p.x + side * half, p.y, clamp(5 * p.scale, 1.4, 6), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // PAPI-style approach lights: two white, two red when on the glide path.
  const onPath = Math.abs(state.altitude - glideAltitude(state)) < 45;
  for (let i = 0; i < 4; i++) {
    const p = project(state, -78, 0, z0 + 60);
    if (!p) break;
    ctx.fillStyle = i < 2 === onPath ? "#ffffff" : "#ff5545";
    ctx.beginPath();
    ctx.arc(p.x + i * 15 * p.scale, p.y, clamp(6 * p.scale, 1.6, 7), 0, Math.PI * 2);
    ctx.fill();
  }
}

// Altitude a tidy 3-degree approach wants at the plane's current distance.
export function glideAltitude(state) {
  const distance = Math.max(0, state.mission.runwayZ - state.z);
  return clamp(distance * 0.052, 0, 420);
}

function drawRings(ctx, state, time) {
  const rings = state.mission.rings;
  // Far rings first so nearer ones overlap them.
  for (let i = rings.length - 1; i >= state.ringsDone; i--) {
    const ring = rings[i];
    const p = project(state, ring.x, ring.y, ring.z);
    if (!p || p.dz > 4600) continue;
    const radius = 58 * p.scale;
    if (radius < 3) continue;
    const isNext = i === state.ringsDone;
    const pulse = isNext ? 1 + Math.sin(time * 5) * 0.045 : 1;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(pulse, pulse * 0.92);
    ctx.lineWidth = clamp(11 * p.scale, 2, 17);
    ctx.strokeStyle = isNext ? "#ffd34d" : "rgba(255,190,90,0.55)";
    ctx.shadowColor = isNext ? "rgba(255,190,60,0.9)" : "transparent";
    ctx.shadowBlur = isNext ? 26 : 0;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.lineWidth = clamp(4 * p.scale, 1, 6);
    ctx.strokeStyle = isNext ? "#fff6d8" : "rgba(255,240,210,0.5)";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
    ctx.stroke();
    // Lanterns around the hoop.
    ctx.fillStyle = isNext ? "#ffe9a3" : "rgba(255,220,150,0.6)";
    for (let lamp = 0; lamp < 8; lamp++) {
      const angle = (lamp / 8) * Math.PI * 2 + time * (isNext ? 0.7 : 0.15);
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * radius, Math.sin(angle) * radius,
        clamp(5 * p.scale, 1.2, 6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (isNext && p.dz > 260) {
      // A bobbing chevron naming the next gate and its distance.
      const bob = Math.sin(time * 4) * 6;
      ctx.fillStyle = "#ffd34d";
      ctx.beginPath();
      ctx.moveTo(p.x - 15, p.y - radius - 34 + bob);
      ctx.lineTo(p.x + 15, p.y - radius - 34 + bob);
      ctx.lineTo(p.x, p.y - radius - 14 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.font = "700 19px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff3cf";
      ctx.fillText(`RING ${i + 1} · ${Math.round(p.dz)} m`, p.x, p.y - radius - 44 + bob);
    }
  }
}

// The mail plane from behind and slightly above: cream fuselage, teal wings
// with mail-red tips, a spinning prop disc and lit navigation lights.
function drawPlane(ctx, state, time) {
  const cx = W / 2 + state.bank * 46;
  const cy = H * 0.68 + Math.sin(time * 2.1) * 4 - state.pitchView * 26;
  const bankAngle = state.bank * 0.62;
  const shake = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0;

  ctx.save();
  ctx.translate(cx + shake, cy + shake * 0.6);
  ctx.rotate(bankAngle);

  // Soft shadow of the wings on the sea far below is skipped in chase view;
  // instead, wingtip vapour trails stream when the bank is hard.
  if (Math.abs(state.bank) > 0.45) {
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 252, 6);
      ctx.quadraticCurveTo(side * 330, 44, side * 430, 96);
      ctx.stroke();
    }
  }

  // Main wing, tapered, with red tips and cream roundels.
  const wing = ctx.createLinearGradient(-270, 0, 270, 0);
  wing.addColorStop(0, "#0f6f6a");
  wing.addColorStop(0.5, "#17a398");
  wing.addColorStop(1, "#0f6f6a");
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-268, 16);
  ctx.quadraticCurveTo(-150, -16, -38, -10);
  ctx.lineTo(38, -10);
  ctx.quadraticCurveTo(150, -16, 268, 16);
  ctx.quadraticCurveTo(150, 30, 40, 26);
  ctx.lineTo(-40, 26);
  ctx.quadraticCurveTo(-150, 30, -268, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#d94343";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 268, 16);
    ctx.quadraticCurveTo(side * 232, 2, side * 208, -2);
    ctx.lineTo(side * 208, 24);
    ctx.quadraticCurveTo(side * 238, 26, side * 268, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff3cf";
    ctx.beginPath();
    ctx.ellipse(side * 158, 8, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d94343";
    ctx.beginPath();
    ctx.ellipse(side * 158, 8, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d94343";
  }

  // Fuselage tapering to the tail, cream over teal cheatline.
  const body = ctx.createLinearGradient(0, -64, 0, 78);
  body.addColorStop(0, "#fff7e2");
  body.addColorStop(0.55, "#f3dfba");
  body.addColorStop(1, "#c9a86f");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.quadraticCurveTo(34, -92, 38, -28);
  ctx.quadraticCurveTo(40, 34, 22, 74);
  ctx.quadraticCurveTo(8, 96, 0, 98);
  ctx.quadraticCurveTo(-8, 96, -22, 74);
  ctx.quadraticCurveTo(-40, 34, -38, -28);
  ctx.quadraticCurveTo(-34, -92, 0, -118);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#12877f";
  ctx.fillRect(-39, 18, 78, 9);

  // Canopy glass with a sunset reflection streak.
  const glass = ctx.createLinearGradient(-24, -92, 24, -30);
  glass.addColorStop(0, "#bfe8ff");
  glass.addColorStop(0.5, "#3d6f9e");
  glass.addColorStop(1, "#1d3d63");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, -62, 25, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-13, -92);
  ctx.quadraticCurveTo(-18, -62, -10, -38);
  ctx.stroke();

  // Tailplane and fin with the courier's sun emblem.
  ctx.fillStyle = "#12877f";
  ctx.beginPath();
  ctx.moveTo(-104, 88);
  ctx.quadraticCurveTo(-40, 70, 0, 74);
  ctx.quadraticCurveTo(40, 70, 104, 88);
  ctx.quadraticCurveTo(44, 100, 0, 98);
  ctx.quadraticCurveTo(-44, 100, -104, 88);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#d94343";
  ctx.beginPath();
  ctx.moveTo(-7, 96);
  ctx.quadraticCurveTo(-4, 38, 0, 30);
  ctx.quadraticCurveTo(5, 38, 8, 96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd34d";
  ctx.beginPath();
  ctx.arc(0.5, 62, 8, 0, Math.PI * 2);
  ctx.fill();

  // Propeller disc ahead of the nose, blurred by speed.
  ctx.fillStyle = `rgba(240,248,255,${0.10 + state.throttle * 0.12})`;
  ctx.beginPath();
  ctx.ellipse(0, -122, 88, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -122, 88, 15, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Navigation lights: red left, green right, white tail strobe.
  const strobe = Math.sin(time * 9) > 0.86 ? 1 : 0.25;
  for (const [x, colour] of [[-268, "#ff4b3e"], [268, "#3eff7a"]]) {
    ctx.fillStyle = colour;
    ctx.shadowColor = colour;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(x, 15, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = `rgba(255,255,255,${strobe})`;
  ctx.shadowColor = "#ffffff";
  ctx.shadowBlur = 18 * strobe;
  ctx.beginPath();
  ctx.arc(0, 98, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.restore();
}

export { W, H, HORIZON, lerp };
