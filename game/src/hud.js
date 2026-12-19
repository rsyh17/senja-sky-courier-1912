// hud.js — the lit instrument panel and flight tapes: altitude, airspeed
// and heading readouts, compass ribbon, throttle / fuel / hull gauges,
// mission banner, warnings and the title and debrief overlays.

import { clamp } from "./input.js";
import { glideAltitude } from "./render.js";

const W = 1280;
const H = 720;

export function drawHud(ctx, state, time) {
  drawCompass(ctx, state);
  drawTape(ctx, 26, "ALT", `${Math.round(state.altitude)} m`, state.altitude / 900,
    state.altitude < 90 ? "#ff7a5c" : "#bfe8ff");
  drawTape(ctx, W - 118, "SPD", `${Math.round(state.speed * 3.6)} km/h`, state.speed / 85,
    state.speed < 34 ? "#ffb35c" : "#bfe8ff");
  drawMissionBanner(ctx, state);
  drawInstrumentPanel(ctx, state, time);
  drawWarnings(ctx, state, time);
  if (state.message && time < state.messageUntil) drawMessage(ctx, state.message);
}

function panel(ctx, x, y, w, h, radius = 14) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = "rgba(13,22,40,0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,211,77,0.45)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function drawCompass(ctx, state) {
  const cx = W / 2;
  panel(ctx, cx - 190, 16, 380, 46, 12);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx - 182, 20, 364, 38, 10);
  ctx.clip();
  ctx.font = "700 19px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  const points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const base = Math.round(state.heading / 15) * 15;
  for (let deg = -90; deg <= 90; deg += 15) {
    const heading = ((base + deg) % 360 + 360) % 360;
    const x = cx + (base + deg - state.heading) * 2.05;
    const major = heading % 45 === 0;
    ctx.fillStyle = major ? "#ffe9a3" : "rgba(210,230,255,0.65)";
    ctx.fillRect(x - 1, 20, 2, major ? 13 : 8);
    if (major) ctx.fillText(points[heading / 45], x, 55);
  }
  ctx.restore();
  ctx.fillStyle = "#ffd34d";
  ctx.beginPath();
  ctx.moveTo(cx - 9, 16);
  ctx.lineTo(cx + 9, 16);
  ctx.lineTo(cx, 30);
  ctx.closePath();
  ctx.fill();
  ctx.font = "800 20px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(`${String(Math.round(state.heading) % 360).padStart(3, "0")}°`, cx, 84);
}

function drawTape(ctx, x, label, value, fraction, colour) {
  panel(ctx, x, 150, 92, 300, 14);
  ctx.font = "800 17px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(210,230,255,0.8)";
  ctx.fillText(label, x + 46, 178);
  // Tick ladder.
  ctx.strokeStyle = "rgba(210,230,255,0.4)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const y = 196 + i * 21;
    ctx.beginPath();
    ctx.moveTo(x + 14, y);
    ctx.lineTo(x + (i % 5 === 0 ? 40 : 28), y);
    ctx.stroke();
  }
  const markerY = 406 - clamp(fraction, 0, 1) * 210;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x + 84, markerY);
  ctx.lineTo(x + 62, markerY - 11);
  ctx.lineTo(x + 62, markerY + 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x + 42, markerY - 2, 22, 4);
  ctx.font = "800 21px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(value, x + 46, 438);
}

function drawMissionBanner(ctx, state) {
  panel(ctx, 26, 16, 330, 78, 14);
  ctx.textAlign = "left";
  ctx.font = "800 21px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#ffe9a3";
  ctx.fillText(state.mission.name.toUpperCase(), 44, 46);
  ctx.font = "600 16px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#dceeff";
  const phase = state.phase === "landing"
    ? "LAND · Pulau Senja runway ahead"
    : `RINGS ${state.ringsDone} / ${state.mission.rings.length} · then land`;
  ctx.fillText(phase, 44, 72);
  // Ring pips.
  for (let i = 0; i < state.mission.rings.length; i++) {
    ctx.fillStyle = i < state.ringsDone ? "#ffd34d" : "rgba(220,238,255,0.3)";
    ctx.beginPath();
    ctx.arc(50 + i * 24, 86, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Score, top right.
  panel(ctx, W - 236, 16, 210, 62, 14);
  ctx.textAlign = "center";
  ctx.font = "700 15px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "rgba(210,230,255,0.8)";
  ctx.fillText("MAIL SCORE", W - 131, 40);
  ctx.font = "800 28px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(String(state.score), W - 131, 70);
}

function gauge(ctx, cx, cy, radius, fraction, label, value, colour) {
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(8,14,28,0.92)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,233,163,0.65)";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Lit arc.
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 7, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * clamp(fraction, 0, 1)));
  ctx.strokeStyle = colour;
  ctx.lineWidth = 6;
  ctx.stroke();
  // Needle.
  const angle = Math.PI * (0.78 + 1.44 * clamp(fraction, 0, 1));
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * (radius - 13), cy + Math.sin(angle) * (radius - 13));
  ctx.stroke();
  ctx.fillStyle = "#ffd34d";
  ctx.beginPath();
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.font = "800 13px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "rgba(210,230,255,0.85)";
  ctx.fillText(label, cx, cy + radius + 17);
  ctx.font = "800 16px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(value, cx, cy + radius - 8);
}

function drawInstrumentPanel(ctx, state, time) {
  panel(ctx, W / 2 - 330, H - 128, 660, 116, 18);
  gauge(ctx, W / 2 - 248, H - 76, 40, state.throttle, "THROTTLE",
    `${Math.round(state.throttle * 100)}%`, "#57d9a3");
  gauge(ctx, W / 2 - 124, H - 76, 40, state.fuel / 100, "FUEL",
    `${Math.round(state.fuel)}`, state.fuel < 22 ? "#ff7a5c" : "#ffd34d");
  gauge(ctx, W / 2, H - 76, 40, state.hull / 100, "HULL",
    `${Math.round(state.hull)}`, state.hull < 35 ? "#ff5545" : "#7ac7ff");

  // Artificial horizon: the little attitude ball pilots actually fly by.
  const hx = W / 2 + 124;
  const hy = H - 76;
  ctx.save();
  ctx.beginPath();
  ctx.arc(hx, hy, 40, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(hx, hy);
  ctx.rotate(-state.bank * 0.8);
  ctx.fillStyle = "#3d7ab8";
  ctx.fillRect(-52, -52 + state.pitchView * 30, 104, 52);
  ctx.fillStyle = "#8a5a33";
  ctx.fillRect(-52, 0 + state.pitchView * 30, 104, 52);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(-52, -1 + state.pitchView * 30, 104, 2);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(hx, hy, 40, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,233,163,0.65)";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.strokeStyle = "#ffd34d";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hx - 26, hy);
  ctx.lineTo(hx - 8, hy);
  ctx.lineTo(hx, hy + 7);
  ctx.lineTo(hx + 8, hy);
  ctx.lineTo(hx + 26, hy);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.font = "800 13px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "rgba(210,230,255,0.85)";
  ctx.fillText("ATTITUDE", hx, hy + 57);

  // Vertical-speed / glide readout on the panel's right end.
  const glide = state.phase === "landing"
    ? `GLIDE ${state.altitude > glideAltitude(state) + 45 ? "HIGH" : state.altitude < glideAltitude(state) - 45 ? "LOW" : "ON PATH"}`
    : `V/S ${state.verticalSpeed >= 0 ? "+" : ""}${state.verticalSpeed.toFixed(1)} m/s`;
  ctx.font = "800 17px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = glide.includes("ON PATH") ? "#57ff9a" : "#dceeff";
  ctx.fillText(glide, W / 2 + 248, H - 84);
  ctx.font = "600 14px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "rgba(210,230,255,0.75)";
  ctx.fillText(state.phase === "landing" ? "flare over the numbers" : "Shift/Ctrl throttle", W / 2 + 248, H - 58);
  void time;
}

function drawWarnings(ctx, state, time) {
  const warnings = [];
  if (state.speed < 34 && state.altitude > 25) warnings.push("STALL — nose down, add power");
  if (state.fuel < 18) warnings.push("LOW FUEL");
  if (state.hull < 35) warnings.push("HULL CRITICAL");
  if (state.inStorm) warnings.push("STORM CELL — get clear!");
  if (warnings.length === 0) return;
  if (Math.sin(time * 6) < -0.25) return; // blink
  ctx.textAlign = "center";
  ctx.font = "800 24px 'Trebuchet MS', sans-serif";
  warnings.forEach((warning, i) => {
    const y = 128 + i * 34;
    panel(ctx, W / 2 - 240, y - 27, 480, 38, 10);
    ctx.fillStyle = "#ffb35c";
    ctx.fillText(warning, W / 2, y);
  });
}

function drawMessage(ctx, message) {
  ctx.textAlign = "center";
  ctx.font = "800 34px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "rgba(13,22,40,0.55)";
  const width = ctx.measureText(message).width + 56;
  ctx.beginPath();
  ctx.roundRect(W / 2 - width / 2, 196, width, 54, 14);
  ctx.fill();
  ctx.fillStyle = "#ffe9a3";
  ctx.fillText(message, W / 2, 233);
}

export function drawTitle(ctx, state, time) {
  ctx.fillStyle = "rgba(10,16,34,0.38)";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.font = "900 84px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#fff3cf";
  ctx.shadowColor = "rgba(255,160,60,0.8)";
  ctx.shadowBlur = 34;
  ctx.fillText("SENJA SKY COURIER", W / 2, 168);
  ctx.shadowBlur = 0;
  ctx.font = "700 27px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#dceeff";
  ctx.fillText("Archipelago Air Mail — rings, weather, fuel and one island runway", W / 2, 212);

  panel(ctx, W / 2 - 420, 246, 840, 218, 20);
  ctx.font = "800 23px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#ffe9a3";
  ctx.fillText("CHOOSE YOUR SORTIE", W / 2, 288);
  state.missions.forEach((mission, i) => {
    const y = 330 + i * 44;
    ctx.font = i === state.missionIndex ? "800 24px 'Trebuchet MS', sans-serif" : "600 22px 'Trebuchet MS', sans-serif";
    ctx.fillStyle = i === state.missionIndex ? "#ffffff" : "rgba(220,238,255,0.75)";
    ctx.fillText(`${mission.name} — ${mission.brief}`, W / 2, y);
  });

  const pulse = 0.72 + Math.sin(time * 4) * 0.28;
  ctx.font = "900 32px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = `rgba(255,211,77,${pulse})`;
  ctx.fillText("PRESS ENTER TO FLY", W / 2, 532);
  ctx.font = "600 20px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#dceeff";
  ctx.fillText("Arrows / WASD pitch & bank · Shift / Ctrl throttle · hold mouse to steer · P pause", W / 2, 572);
  ctx.fillText("Thread every golden ring, dodge the storm cells, land slow and centred.", W / 2, 602);
}

export function drawDebrief(ctx, state, grade) {
  ctx.fillStyle = "rgba(10,16,34,0.55)";
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 360, 150, 720, 380, 22);
  ctx.textAlign = "center";
  ctx.font = "900 52px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = state.outcome === "landed" ? "#57ff9a" : "#ff8a6b";
  ctx.fillText(state.outcome === "landed" ? "MAIL DELIVERED!" : "SORTIE OVER", W / 2, 228);
  ctx.font = "700 24px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#dceeff";
  ctx.fillText(state.outcomeText, W / 2, 272);
  ctx.font = "600 22px 'Trebuchet MS', sans-serif";
  const lines = [
    `Rings threaded   ${state.ringsDone} / ${state.mission.rings.length}`,
    `Hull remaining   ${Math.round(state.hull)}%      Fuel   ${Math.round(state.fuel)}`,
    `Touchdown        ${state.landingText}`,
    `Mail score       ${state.score}`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 326 + i * 38));
  ctx.font = "900 34px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#ffd34d";
  ctx.fillText(grade.label, W / 2, 500);
  ctx.font = "700 20px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#dceeff";
  ctx.fillText("Enter — fly again · 1–3 — change sortie", W / 2, 560);
}
