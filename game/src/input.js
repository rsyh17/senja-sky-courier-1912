// input.js — keyboard, mouse and touch controls for Senja Sky Courier.
// The game reads a plain axes object each frame; this module owns every
// listener and translates devices into pitch, roll and throttle intent.

export function createInput(canvas, onAction) {
  const keys = new Set();
  const input = {
    pitch: 0, // -1 nose down … +1 nose up
    roll: 0, // -1 bank left … +1 bank right
    throttleDelta: 0,
    mouseSteer: false,
    mouseX: 0,
    mouseY: 0,
  };

  const down = (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) onAction(key);
    keys.add(key);
  };
  const up = (event) => keys.delete(event.key.toLowerCase());

  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", () => keys.clear());

  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  });
  canvas.addEventListener("pointerdown", (event) => {
    input.mouseSteer = true;
    canvas.setPointerCapture(event.pointerId);
    onAction("pointer");
  });
  canvas.addEventListener("pointerup", () => { input.mouseSteer = false; });
  canvas.addEventListener("pointercancel", () => { input.mouseSteer = false; });

  // Fold the held keys (and the pointer, while it is held) into axes.
  input.poll = () => {
    let pitch = 0;
    let roll = 0;
    if (keys.has("arrowup") || keys.has("w")) pitch += 1;
    if (keys.has("arrowdown") || keys.has("s")) pitch -= 1;
    if (keys.has("arrowleft") || keys.has("a")) roll -= 1;
    if (keys.has("arrowright") || keys.has("d")) roll += 1;
    if (input.mouseSteer) {
      roll += clamp(input.mouseX * 1.6, -1, 1);
      pitch += clamp(-input.mouseY * 1.4, -1, 1);
    }
    input.pitch = clamp(pitch, -1, 1);
    input.roll = clamp(roll, -1, 1);
    input.throttleDelta =
      (keys.has("shift") || keys.has("+") || keys.has("=") ? 1 : 0) -
      (keys.has("control") || keys.has("-") || keys.has("_") ? 1 : 0);
    return input;
  };

  return input;
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
