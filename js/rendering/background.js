// background.js — Background rendering for Into the Dark
// Internal resolution: 320x180

const WIDTH = 320;
const HEIGHT = 180;
const GROUND_HEIGHT = 20;

// Seeded pseudo-random for deterministic terrain
function seededRand(seed) {
  let s = seed | 0;
  return function () {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

// Pre-generate parallax layer shapes
const layers = [];
for (let l = 0; l < 3; l++) {
  const rng = seededRand(42 + l * 137);
  const shapes = [];
  const count = 12 + l * 6;
  for (let i = 0; i < count; i++) {
    shapes.push({
      x: rng() * WIDTH * 2,
      w: 6 + rng() * 18 - l * 3,
      h: 15 + rng() * 40 + l * 10,
      type: rng() < 0.4 ? 'triangle' : 'rect',
      topVariance: rng() * 8,
    });
  }
  layers.push(shapes);
}

// Pre-generate ground texture pixels
const groundPixels = [];
{
  const rng = seededRand(999);
  for (let i = 0; i < 200; i++) {
    groundPixels.push({
      x: Math.floor(rng() * WIDTH),
      y: Math.floor(rng() * GROUND_HEIGHT),
      brightness: rng() * 0.15,
    });
  }
}

/**
 * Get zone color scheme. Returns { r, g, b } for the zone tint.
 */
function getZoneColor(zone) {
  const colors = [
    { r: 20, g: 25, b: 35 },   // Zone 0: dark blue-gray
    { r: 25, g: 20, b: 30 },   // Zone 1: muted purple
    { r: 18, g: 22, b: 18 },   // Zone 2: dark green
    { r: 30, g: 15, b: 15 },   // Zone 3: dark crimson
    { r: 10, g: 15, b: 25 },   // Zone 4: cold blue
    { r: 22, g: 10, b: 22 },   // Zone 5: deep violet
    { r: 12, g: 12, b: 12 },   // Zone 6: near black
    { r: 8, g: 8, b: 10 },     // Zone 7: abyss
    { r: 5, g: 5, b: 5 },      // Zone 8 (???): void
  ];
  const idx = Math.min(zone || 0, colors.length - 1);
  return colors[idx];
}

/**
 * Render the game background.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state — expects state.zone (number), state.distance (number), state.sanity, state.maxSanity
 * @param {number} gameTime — elapsed time in seconds
 */
export function renderBackground(ctx, state, gameTime) {
  const zone = state.zone || 0;
  const distance = state.distance || 0;
  const zoneColor = getZoneColor(zone);

  // Darkness multiplier: later zones are darker
  const darkMul = Math.max(0.15, 1 - zone * 0.09);

  // --- Sky gradient ---
  const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT - GROUND_HEIGHT);
  const r1 = Math.floor(zoneColor.r * darkMul);
  const g1 = Math.floor(zoneColor.g * darkMul);
  const b1 = Math.floor(zoneColor.b * darkMul);
  const r2 = Math.floor(zoneColor.r * darkMul * 0.5);
  const g2 = Math.floor(zoneColor.g * darkMul * 0.5);
  const b2 = Math.floor(zoneColor.b * darkMul * 0.5);
  grad.addColorStop(0, `rgb(${r1},${g1},${b1})`);
  grad.addColorStop(1, `rgb(${r2},${g2},${b2})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // --- Distant light (pale yellowish glow at center-right horizon) ---
  const lightDim = Math.max(0.05, 1 - zone * 0.12);
  let lightPulse = 0.6 + 0.4 * Math.sin(gameTime * 0.8);

  // Zone 8: flicker and distort the light
  if (zone >= 7) {
    lightPulse *= 0.3 + 0.7 * Math.abs(Math.sin(gameTime * 12.7)) *
      Math.abs(Math.cos(gameTime * 7.3));
    // Random flicker
    if (Math.sin(gameTime * 31.4) > 0.7) lightPulse *= 0.1;
  }

  const lightAlpha = lightDim * lightPulse * 0.35;
  const lightX = WIDTH * 0.72;
  const lightY = HEIGHT - GROUND_HEIGHT - 5;
  const lightRadius = 60 + 10 * Math.sin(gameTime * 0.5);

  const lightGrad = ctx.createRadialGradient(lightX, lightY, 0, lightX, lightY, lightRadius);
  lightGrad.addColorStop(0, `rgba(255,245,200,${lightAlpha})`);
  lightGrad.addColorStop(0.5, `rgba(255,240,180,${lightAlpha * 0.4})`);
  lightGrad.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = lightGrad;
  ctx.fillRect(lightX - lightRadius, lightY - lightRadius, lightRadius * 2, lightRadius * 2);

  // --- Parallax layers ---
  const scrollSpeeds = [0.05, 0.12, 0.25];
  const layerYBases = [HEIGHT - GROUND_HEIGHT - 50, HEIGHT - GROUND_HEIGHT - 30, HEIGHT - GROUND_HEIGHT - 10];
  const layerAlphas = [0.3, 0.5, 0.7];

  for (let l = 0; l < 3; l++) {
    const speed = scrollSpeeds[l];
    const offset = (distance * speed * 10) % (WIDTH * 2);
    const yBase = layerYBases[l];
    const alpha = layerAlphas[l] * darkMul;
    const shapes = layers[l];

    ctx.fillStyle = `rgba(0,0,0,${alpha})`;

    for (let i = 0; i < shapes.length; i++) {
      const s = shapes[i];
      let sx = ((s.x - offset) % (WIDTH * 2));
      if (sx < -40) sx += WIDTH * 2;
      if (sx > WIDTH + 40) continue;

      const sh = s.h * (0.5 + l * 0.25);
      const sy = yBase - sh;

      if (s.type === 'triangle') {
        ctx.beginPath();
        ctx.moveTo(sx, yBase);
        ctx.lineTo(sx + s.w * 0.5, sy - s.topVariance);
        ctx.lineTo(sx + s.w, yBase);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(sx, sy, s.w, sh + s.topVariance);
        // Jagged top
        ctx.fillRect(sx + 1, sy - 2, s.w - 2, 2);
      }
    }
  }

  // --- Ground strip ---
  const groundY = HEIGHT - GROUND_HEIGHT;
  const gr = Math.floor(zoneColor.r * darkMul * 0.3);
  const gg = Math.floor(zoneColor.g * darkMul * 0.3);
  const gb = Math.floor(zoneColor.b * darkMul * 0.3);
  ctx.fillStyle = `rgb(${gr},${gg},${gb})`;
  ctx.fillRect(0, groundY, WIDTH, GROUND_HEIGHT);

  // Ground texture: subtle random dark pixels
  for (let i = 0; i < groundPixels.length; i++) {
    const p = groundPixels[i];
    const px = (p.x + Math.floor(distance * 0.3)) % WIDTH;
    const brightness = p.brightness * darkMul;
    ctx.fillStyle = `rgba(255,255,255,${brightness})`;
    ctx.fillRect(px, groundY + p.y, 1, 1);
  }

  // Additional darker line at the ground edge
  ctx.fillStyle = `rgba(0,0,0,0.4)`;
  ctx.fillRect(0, groundY, WIDTH, 1);
}
