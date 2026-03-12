/**
 * camera.js — Screen-shake, drift, and offset for the horror camera.
 */

const state = {
  shakeIntensity: 0,
  shakeDecay: 0.9,       // multiplicative decay per update
  offsetX: 0,
  offsetY: 0,
  driftX: 0,             // pixels per second
  driftY: 0,
  _driftAccumX: 0,
  _driftAccumY: 0,
};

/**
 * Trigger a screen shake.
 * @param {number} intensity — maximum pixel displacement (e.g. 4 for subtle, 12 for violent)
 */
export function shake(intensity) {
  state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
}

/**
 * Update the camera each fixed tick.
 * @param {number} dt — timestep in seconds
 */
export function update(dt) {
  // --- Shake ---
  if (state.shakeIntensity > 0.1) {
    state.offsetX = (Math.random() * 2 - 1) * state.shakeIntensity;
    state.offsetY = (Math.random() * 2 - 1) * state.shakeIntensity;
    state.shakeIntensity *= state.shakeDecay;
  } else {
    state.shakeIntensity = 0;
    state.offsetX = 0;
    state.offsetY = 0;
  }

  // --- Drift ---
  // Slow sinusoidal wander layered on top of shake
  state._driftAccumX += state.driftX * dt;
  state._driftAccumY += state.driftY * dt;

  // Wrap accumulators to keep values small
  const WRAP = 100;
  if (state._driftAccumX > WRAP) state._driftAccumX -= WRAP * 2;
  if (state._driftAccumX < -WRAP) state._driftAccumX += WRAP * 2;
  if (state._driftAccumY > WRAP) state._driftAccumY -= WRAP * 2;
  if (state._driftAccumY < -WRAP) state._driftAccumY += WRAP * 2;

  state.offsetX += Math.sin(state._driftAccumX * 0.1) * 0.5;
  state.offsetY += Math.sin(state._driftAccumY * 0.1) * 0.3;
}

/**
 * Get the current camera offset for rendering.
 * Apply by translating the drawing context before scene rendering.
 * @returns {{ x: number, y: number }}
 */
export function getOffset() {
  return {
    x: Math.round(state.offsetX),
    y: Math.round(state.offsetY),
  };
}

/**
 * Set a slow ambient drift direction (in pixels per second).
 * @param {number} x
 * @param {number} y
 */
export function setDrift(x, y) {
  state.driftX = x;
  state.driftY = y;
  state._driftAccumX = 0;
  state._driftAccumY = 0;
}
