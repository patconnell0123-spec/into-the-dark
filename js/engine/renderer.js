/**
 * renderer.js — Pixel-perfect renderer with offscreen canvas at 320x180
 * scaled to fill the window in 16:9 letterbox.
 */

const INTERNAL_W = 320;
const INTERNAL_H = 180;

let displayCanvas = null;
let displayCtx = null;
let offscreen = null;
let offCtx = null;

/**
 * Initialise the renderer.
 * @param {HTMLCanvasElement} canvas — the visible canvas element in the DOM
 */
export function init(canvas) {
  displayCanvas = canvas;
  displayCtx = displayCanvas.getContext("2d");

  // Offscreen canvas at internal resolution
  offscreen = document.createElement("canvas");
  offscreen.width = INTERNAL_W;
  offscreen.height = INTERNAL_H;
  offCtx = offscreen.getContext("2d");

  // Disable smoothing on both contexts for crisp pixels
  displayCtx.imageSmoothingEnabled = false;
  offCtx.imageSmoothingEnabled = false;

  // Initial sizing
  resize();

  // Listen for window resizes
  window.addEventListener("resize", resize);
}

/**
 * Return the offscreen 2D context for game drawing.
 * @returns {CanvasRenderingContext2D}
 */
export function getCtx() {
  return offCtx;
}

/**
 * Scale and blit the offscreen buffer onto the display canvas,
 * centered with letterboxing.
 */
export function present() {
  // Clear the display canvas (letterbox bars will show as black)
  displayCtx.clearRect(0, 0, displayCanvas.width, displayCanvas.height);

  // Compute destination rectangle that fits 16:9 within the display canvas
  const displayW = displayCanvas.width;
  const displayH = displayCanvas.height;
  const scaleX = displayW / INTERNAL_W;
  const scaleY = displayH / INTERNAL_H;
  const scale = Math.min(scaleX, scaleY);

  const destW = Math.floor(INTERNAL_W * scale);
  const destH = Math.floor(INTERNAL_H * scale);
  const destX = Math.floor((displayW - destW) / 2);
  const destY = Math.floor((displayH - destH) / 2);

  // Ensure crisp nearest-neighbour scaling
  displayCtx.imageSmoothingEnabled = false;

  displayCtx.drawImage(offscreen, 0, 0, INTERNAL_W, INTERNAL_H, destX, destY, destW, destH);
}

/**
 * Resize the display canvas to fill the window while maintaining 16:9 aspect ratio.
 */
export function resize() {
  if (!displayCanvas) return;

  const windowW = window.innerWidth;
  const windowH = window.innerHeight;

  // The display canvas itself fills the window; letterboxing is handled in present()
  displayCanvas.width = windowW;
  displayCanvas.height = windowH;

  // Re-disable smoothing after resize (some browsers reset it)
  displayCtx.imageSmoothingEnabled = false;
}

/**
 * Clear the offscreen canvas with a solid colour.
 * @param {string} color — CSS colour string, e.g. "#0a0a0a"
 */
export function clear(color) {
  offCtx.fillStyle = color;
  offCtx.fillRect(0, 0, INTERNAL_W, INTERNAL_H);
}
