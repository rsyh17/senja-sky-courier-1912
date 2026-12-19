// main.js — Senja Sky Courier game state, flight model and main loop.
// You are the archipelago's mail pilot at sunset: thread the golden rings
// in order, keep clear of storm cells, watch fuel and hull, then put the
// little cream-and-teal plane down on Pulau Senja's lit runway.

import { MISSIONS, stormCells, sortieGrade } from "./missions.js";
import { createInput, clamp, lerp } from "./input.js";
import { drawScene } from "./render.js";
import { drawHud, drawTitle, drawDebrief } from "./hud.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
document.body.classList.add("playing");

const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const state = {
  missions: MISSIONS,
  missionIndex: 0,
  mission: MISSIONS[0],
  storms: stormCells(MISSIONS[0]),
  screen: "title", // title | flying | paused | debrief
  phase: "rings", // rings | landing
  x: 0,
  z: 0,
  altitude: 340,
  speed: 52, // m/s
  heading: 42,
  bank: 0,
  pitchView: 0,
  verticalSpeed: 0,
  throttle: 0.62,
  fuel: 100,
  hull: 100,
  ringsDone: 0,
  score: 0,
  shake: 0,
  flash: 0,
  inStorm: false,
  message: "",
  messageUntil: 0,
  outcome: "",
  outcomeText: "",
  landingScore: 0,
  landingText: "—",
  stormCooldown: 0,
};

let audio = null;
function ensureAudio() {
  if (audio || shot) return;
  try {
    const ctxAudio = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 82;
    gain.gain.value = 0.0;
    const filter = ctxAudio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    osc.connect(filter).connect(gain).connect(ctxAudio.destination);
    osc.start();
    audio = { ctxAudio, osc, gain };
  } catch {
    audio = null; // sound is a garnish; the sortie flies without it
  }
}

function chime(good) {
  if (!audio) return;
  const { ctxAudio } = audio;
  const osc = ctxAudio.createOscillator();
  const gain = ctxAudio.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(good ? 880 : 196, ctxAudio.currentTime);
  osc.frequency.exponentialRampToValueAtTime(good ? 1318 : 130, ctxAudio.currentTime + 0.22);
  gain.gain.setValueAtTime(0.16, ctxAudio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctxAudio.currentTime + 0.3);
  osc.connect(gain).connect(ctxAudio.destination);
  osc.start();
  osc.stop(ctxAudio.currentTime + 0.32);
}

function startSortie(index) {
  state.missionIndex = index;
  state.mission = MISSIONS[index];
  state.storms = stormCells(state.mission);
  state.screen = "flying";
  state.phase = "rings";
  state.x = 0;
  state.z = 0;
  state.altitude = 340;
  state.speed = 52;
  state.heading = 42;
  state.bank = 0;
  state.pitchView = 0;
  state.verticalSpeed = 0;
  state.throttle = 0.62;
  state.fuel = state.mission.fuel;
  state.hull = 100;
  state.ringsDone = 0;
  state.score = 0;
  state.shake = 0;
  state.flash = 0;
  state.inStorm = false;
  state.outcome = "";
  state.landingScore = 0;
  state.landingText = "—";
  say(`${state.mission.name} — good hunting, courier!`, 2.6);
}

function say(message, seconds) {
  state.message = message;
  state.messageUntil = performance.now() / 1000 + seconds;
}

function finish(outcome, text) {
  state.screen = "debrief";
  state.outcome = outcome;
  state.outcomeText = text;
  if (audio) audio.gain.gain.value = 0;
  chime(outcome === "landed");
}

const input = createInput(canvas, (key) => {
  ensureAudio();
  if (key === "1" || key === "2" || key === "3") {
    const index = Number(key) - 1;
    if (state.screen === "title" || state.screen === "debrief") {
      state.missionIndex = index;
      state.mission = MISSIONS[index];
      state.storms = stormCells(state.mission);
    }
  }
  if (key === "enter" || key === " ") {
    if (state.screen === "title" || state.screen === "debrief") startSortie(state.missionIndex);
  }
  if (key === "p" && state.screen === "flying") state.screen = "paused";
  else if (key === "p" && state.screen === "paused") state.screen = "flying";
  if (key === "r" && state.screen !== "title") startSortie(state.missionIndex);
});

// One physics step. Throttle sets the energy, pitch trades speed for
// altitude, bank turns the heading and slides the plane across the route,
// and a slow, steep plane stalls and mushes toward the sea.
function step(dt, time) {
  const axes = input.poll();
  state.throttle = clamp(state.throttle + axes.throttleDelta * dt * 0.55, 0, 1);

  const targetBank = axes.roll;
  state.bank = lerp(state.bank, targetBank, 1 - Math.exp(-dt * 3.2));
  state.pitchView = lerp(state.pitchView, axes.pitch, 1 - Math.exp(-dt * 3.6));

  const windDrift = state.mission.wind;
  state.heading = (state.heading + state.bank * dt * 16 + 360) % 360;
  state.x += (state.bank * state.speed * 0.62 + windDrift) * dt;
  state.x = clamp(state.x, -950, 950);

  const climb = axes.pitch * 17 - Math.max(0, 36 - state.speed) * 0.55;
  state.verticalSpeed = lerp(state.verticalSpeed, climb, 1 - Math.exp(-dt * 2.4));
  state.altitude += state.verticalSpeed * dt;

  const thrustSpeed = 26 + state.throttle * 62;
  state.speed = lerp(state.speed, thrustSpeed - axes.pitch * 11, 1 - Math.exp(-dt * 0.55));
  state.speed = clamp(state.speed, 16, 92);
  state.z += state.speed * dt;

  if (state.fuel > 0) state.fuel = Math.max(0, state.fuel - dt * (0.55 + state.throttle * 1.15));
  else state.throttle = Math.max(0, state.throttle - dt * 0.4);

  state.shake = Math.max(0, state.shake - dt * 1.8);
  state.flash = Math.max(0, state.flash - dt * 2.4);
  state.stormCooldown = Math.max(0, state.stormCooldown - dt);

  checkRing(time);
  checkStorms(dt);
  checkGround();
  if (audio) {
    audio.osc.frequency.value = 58 + state.throttle * 74;
    audio.gain.gain.value = state.screen === "flying" ? 0.028 + state.throttle * 0.03 : 0;
  }
}

function checkRing(time) {
  if (state.phase !== "rings") return;
  const ring = state.mission.rings[state.ringsDone];
  if (!ring) return;
  if (state.z < ring.z) return;
  const dx = state.x - ring.x;
  const dy = state.altitude - ring.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= 58) {
    const centred = distance <= 22;
    state.ringsDone += 1;
    state.score += centred ? 250 : 150;
    state.flash = 0.8;
    say(centred ? "Dead centre! +250" : "Through the ring! +150", 1.8);
    chime(true);
    if (state.ringsDone >= state.mission.rings.length) {
      state.phase = "landing";
      say("All rings! Line up on the Pulau Senja runway", 3.2);
    }
  } else {
    // Missed gates stay behind you; the mail still has to land.
    state.ringsDone += 1;
    state.score = Math.max(0, state.score - 40);
    say("Missed that ring — the next one counts double in pride", 2.2);
    chime(false);
    if (state.ringsDone >= state.mission.rings.length) state.phase = "landing";
  }
  void time;
}

function checkStorms(dt) {
  state.inStorm = false;
  for (const cell of state.storms) {
    const distance = Math.hypot(state.x - cell.x, state.altitude - cell.y, (state.z - cell.z) * 0.7);
    if (distance < cell.radius) {
      state.inStorm = true;
      state.shake = Math.min(1, state.shake + dt * 3);
      state.bank += Math.sin(performance.now() / 90) * dt * 1.6;
      if (state.stormCooldown <= 0) {
        state.hull = Math.max(0, state.hull - 7);
        state.stormCooldown = 1.1;
        say("Hail and turbulence! Hull taking damage", 1.6);
        chime(false);
      }
    }
  }
  if (state.hull <= 0) finish("down", "The airframe gave up over the lagoon. The mail is damp but recoverable.");
}

function checkGround() {
  const runwayZ = state.mission.runwayZ;
  const overRunway = state.z >= runwayZ && state.z <= runwayZ + 1500 && Math.abs(state.x) <= 52;
  if (state.altitude > 4) {
    if (state.z > runwayZ + 1900 && state.phase === "landing") {
      finish("overshot", "You sailed past Pulau Senja into the dusk. Turn back tomorrow, courier.");
    }
    return;
  }
  state.altitude = Math.max(0, state.altitude);
  if (overRunway && state.phase === "landing") {
    const gentle = state.verticalSpeed > -7;
    const slow = state.speed < 58;
    const centred = Math.abs(state.x) < 24;
    state.landingScore = (gentle ? 45 : 12) + (slow ? 35 : 8) + (centred ? 20 : 6);
    state.landingText = gentle && slow
      ? `greased it on at ${Math.round(state.speed * 3.6)} km/h`
      : `firm arrival at ${Math.round(state.speed * 3.6)} km/h`;
    state.score += state.landingScore * 4;
    finish("landed", centred
      ? "Wheels kiss the centreline as the runway lights bloom."
      : "Down safe, if not exactly on the paint. The postmaster approves.");
  } else if (overRunway) {
    finish("down", "You landed before delivering the mail. The rings still wait above.");
  } else {
    finish("down", state.altitude <= 0 && state.speed > 60
      ? "Too fast, too low — the lagoon caught the plane."
      : "A water landing among the fishing boats. Everyone is fine; the stamps are not.");
  }
}

// Screenshot presets: deterministic, richly staged frames the maker captures
// with ?shot=cover|rings|landing|title. They set state, never fake pixels.
function applyShot(name) {
  if (name === "title") {
    state.screen = "title";
    state.z = 2600;
    state.altitude = 380;
    state.bank = -0.35;
    return;
  }
  startSortie(name === "landing" ? 2 : 1);
  state.message = "";
  if (name === "cover") {
    state.z = 1180;
    state.x = -40;
    state.altitude = 392;
    state.speed = 61;
    state.throttle = 0.74;
    state.bank = -0.42;
    state.pitchView = 0.25;
    state.ringsDone = 1;
    state.score = 250;
    state.fuel = 76;
  } else if (name === "rings") {
    state.z = 3050;
    state.x = 30;
    state.altitude = 356;
    state.speed = 57;
    state.throttle = 0.68;
    state.bank = 0.38;
    state.pitchView = -0.1;
    state.ringsDone = 3;
    state.score = 700;
    state.fuel = 58;
    state.hull = 86;
  } else if (name === "landing") {
    state.phase = "landing";
    state.ringsDone = state.mission.rings.length;
    state.z = state.mission.runwayZ - 1150;
    state.x = 8;
    state.altitude = 96;
    state.speed = 43;
    state.throttle = 0.34;
    state.bank = 0.08;
    state.pitchView = -0.32;
    state.verticalSpeed = -3.4;
    state.score = 1150;
    state.fuel = 31;
  }
}

if (shot) applyShot(shot);

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  const time = now / 1000;
  if (state.screen === "flying" && !shot) step(dt, time);
  drawScene(ctx, state, shot ? 12.5 : time);
  if (state.screen === "title") drawTitle(ctx, state, time);
  else if (state.screen === "debrief") drawDebrief(ctx, state, sortieGrade(state));
  else {
    drawHud(ctx, state, time);
    if (state.screen === "paused") {
      ctx.textAlign = "center";
      ctx.font = "900 54px 'Trebuchet MS', sans-serif";
      ctx.fillStyle = "#fff3cf";
      ctx.fillText("PAUSED — P to resume", 640, 340);
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
