/**
 * particles.js — Lightweight pixel-particle system with horror presets.
 */

/** @type {Array<Particle>} */
export const particles = [];

/**
 * @typedef {Object} Particle
 * @property {number} x
 * @property {number} y
 * @property {number} vx        — velocity x (px/s)
 * @property {number} vy        — velocity y (px/s)
 * @property {number} life      — remaining life in seconds
 * @property {number} maxLife   — original life span
 * @property {number} size      — side length in pixels
 * @property {number} gravity   — downward acceleration (px/s^2)
 * @property {string} color
 */

/**
 * Emit particles at a position.
 * @param {number} x
 * @param {number} y
 * @param {number} count
 * @param {Object}  [options]
 * @param {string}  [options.color="#ffffff"]
 * @param {number}  [options.speed=20]        — base speed px/s
 * @param {number}  [options.life=1]          — lifetime in seconds
 * @param {number}  [options.size=1]          — pixel size
 * @param {number}  [options.gravity=0]       — px/s^2 downward
 * @param {number}  [options.spread=Math.PI*2] — emission arc in radians
 * @param {number}  [options.angle=0]         — centre of emission arc
 * @param {string[]} [options.colors]         — if provided, pick a random colour per particle
 */
export function emit(x, y, count, options = {}) {
  const {
    color = "#ffffff",
    speed = 20,
    life = 1,
    size = 1,
    gravity = 0,
    spread = Math.PI * 2,
    angle = 0,
    colors = null,
  } = options;

  for (let i = 0; i < count; i++) {
    const a = angle + (Math.random() - 0.5) * spread;
    const s = speed * (0.5 + Math.random() * 0.5);
    const l = life * (0.7 + Math.random() * 0.6);

    particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: l,
      maxLife: l,
      size,
      gravity,
      color: colors ? colors[Math.floor(Math.random() * colors.length)] : color,
    });
  }
}

/**
 * Update all particles. Call once per fixed tick.
 * @param {number} dt — seconds
 */
export function update(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;

    if (p.life <= 0) {
      // Swap-remove for performance
      particles[i] = particles[particles.length - 1];
      particles.pop();
    }
  }
}

/**
 * Render all living particles as small pixel rectangles.
 * @param {CanvasRenderingContext2D} ctx — the offscreen context
 */
export function render(ctx) {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

// ——————————————————————————————————————————————
// Presets
// ——————————————————————————————————————————————

/**
 * Slow gray dust motes drifting upward.
 */
export function emitDust(x, y) {
  emit(x, y, 4, {
    colors: ["#888888", "#999999", "#777777", "#aaaaaa"],
    speed: 6,
    life: 2.5,
    size: 1,
    gravity: -3,
    spread: Math.PI * 0.6,
    angle: -Math.PI / 2, // upward
  });
}

/**
 * Orange / red embers rising.
 */
export function emitEmbers(x, y) {
  emit(x, y, 6, {
    colors: ["#ff6600", "#ff3300", "#ff9933", "#ffcc00"],
    speed: 18,
    life: 1.2,
    size: 1,
    gravity: -25,
    spread: Math.PI * 0.4,
    angle: -Math.PI / 2,
  });
}

/**
 * White / cyan horizontal glitch streaks.
 */
export function emitGlitch(x, y) {
  emit(x, y, 8, {
    colors: ["#ffffff", "#00ffff", "#ccffff", "#88ffff"],
    speed: 80,
    life: 0.15,
    size: 1,
    gravity: 0,
    spread: Math.PI * 0.1,
    angle: Math.random() < 0.5 ? 0 : Math.PI, // left or right
  });
}

/**
 * Purple / magenta fragments on sanity loss.
 */
export function emitSanityLoss(x, y) {
  emit(x, y, 12, {
    colors: ["#9900ff", "#cc00ff", "#ff00cc", "#6600cc", "#ff66ff"],
    speed: 30,
    life: 0.8,
    size: 2,
    gravity: 15,
    spread: Math.PI * 2,
    angle: 0,
  });
}
