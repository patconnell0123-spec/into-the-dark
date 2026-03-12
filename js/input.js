// input.js — Click handling and click-rate tracking

const MAX_TIMESTAMPS = 50;
const RATE_WINDOW = 1000; // ms window for click rate calculation

let clickTimestamps = [];
let clickListeners = [];
let lastClickX = 0;

/**
 * Initialize click input on the given canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {function} toInternalCoords — (clientX, clientY) => {x, y} in 320x180 space
 */
export function init(canvas, toInternalCoords) {
  canvas.addEventListener('click', (e) => {
    const now = performance.now();
    clickTimestamps.push(now);

    // Trim old timestamps
    const cutoff = now - RATE_WINDOW * 3;
    while (clickTimestamps.length > MAX_TIMESTAMPS && clickTimestamps[0] < cutoff) {
      clickTimestamps.shift();
    }

    const coords = toInternalCoords(e.clientX, e.clientY);
    lastClickX = coords.x;
    for (const listener of clickListeners) {
      listener(coords.x, coords.y);
    }
  });

  // Scroll for upgrade panel
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    for (const listener of scrollListeners) {
      listener(Math.sign(e.deltaY));
    }
  }, { passive: false });
}

let scrollListeners = [];

/**
 * Register a click listener.
 * @param {function} fn — (x, y) in internal coords
 */
export function onClick(fn) {
  clickListeners.push(fn);
}

/**
 * Register a scroll listener.
 * @param {function} fn — (direction: number) +1=down, -1=up
 */
export function onScroll(fn) {
  scrollListeners.push(fn);
}

/**
 * Get current click rate in clicks/second over the last second.
 * @returns {number}
 */
export function getClickRate() {
  const now = performance.now();
  const cutoff = now - RATE_WINDOW;
  const recent = clickTimestamps.filter(t => t >= cutoff);
  return recent.length;
}

/**
 * Get the timestamp of the last click.
 * @returns {number} performance.now() timestamp, or 0
 */
export function getLastClickTime() {
  return clickTimestamps.length > 0 ? clickTimestamps[clickTimestamps.length - 1] : 0;
}

/**
 * Get the X coordinate of the last click (in internal 320x180 space).
 * @returns {number}
 */
export function getLastClickX() {
  return lastClickX;
}
