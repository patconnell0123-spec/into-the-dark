/**
 * gameLoop.js — Fixed-timestep game loop with variable rendering.
 *
 * Usage:
 *   const loop = createGameLoop(update, render);
 *   loop.start();
 *   loop.stop();
 */

const FIXED_DT = 1 / 60; // 60 updates per second
const MAX_FRAME_SKIP = 5; // prevent spiral-of-death

/**
 * Create a game loop that calls updateFn at a fixed 60 Hz rate
 * and renderFn every animation frame with an interpolation alpha.
 *
 * @param {(dt: number) => void} updateFn  — receives fixed dt in seconds
 * @param {(alpha: number) => void} renderFn — receives interpolation alpha [0,1]
 * @returns {{ start: () => void, stop: () => void, getElapsed: () => number }}
 */
export function createGameLoop(updateFn, renderFn) {
  let rafId = null;
  let running = false;
  let accumulator = 0;
  let lastTimestamp = 0;
  let elapsedTime = 0;

  function frame(timestamp) {
    if (!running) return;

    rafId = requestAnimationFrame(frame);

    // First frame — seed the timestamp, don't simulate
    if (lastTimestamp === 0) {
      lastTimestamp = timestamp;
      return;
    }

    // Raw frame delta in seconds, clamped to avoid huge jumps (e.g. tab-away)
    let frameDelta = (timestamp - lastTimestamp) / 1000;
    if (frameDelta > FIXED_DT * MAX_FRAME_SKIP) {
      frameDelta = FIXED_DT * MAX_FRAME_SKIP;
    }
    lastTimestamp = timestamp;
    accumulator += frameDelta;

    // Fixed-step updates
    while (accumulator >= FIXED_DT) {
      updateFn(FIXED_DT);
      accumulator -= FIXED_DT;
      elapsedTime += FIXED_DT;
    }

    // Interpolation alpha for smooth rendering between fixed steps
    const alpha = accumulator / FIXED_DT;
    renderFn(alpha);
  }

  return {
    /** Start the loop. Safe to call multiple times. */
    start() {
      if (running) return;
      running = true;
      lastTimestamp = 0;
      accumulator = 0;
      rafId = requestAnimationFrame(frame);
    },

    /** Stop the loop and cancel any pending frame. */
    stop() {
      running = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },

    /** Total elapsed simulation time in seconds. */
    getElapsed() {
      return elapsedTime;
    },
  };
}
