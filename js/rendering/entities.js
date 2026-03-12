// entities.js — Horror entity rendering for Into the Dark
// Entities appear based on sanity level and zone

const WIDTH = 320;
const HEIGHT = 180;
const GROUND_Y = 160;

// Deterministic hash for stable entity positioning
function hash(a, b) {
  let h = (a * 2654435761 ^ b * 340573321) & 0x7fffffff;
  return (h % 10000) / 10000;
}

/**
 * Draw shadow flickers at screen edges.
 */
function drawShadowFlickers(ctx, gameTime) {
  const count = 3;
  for (let i = 0; i < count; i++) {
    const phase = gameTime * 1.5 + i * 2.1;
    const alpha = Math.max(0, Math.sin(phase) * 0.6 - 0.2);
    if (alpha <= 0) continue;

    const side = i % 2 === 0; // left or right
    const x = side ? -2 + Math.sin(phase * 0.7) * 5 : WIDTH - 10 + Math.sin(phase * 0.7) * 5;
    const y = 40 + hash(i, 77) * 80;
    const h = 20 + hash(i, 33) * 30;

    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    ctx.fillRect(x, y, 12, h);

    // Irregular top
    ctx.fillRect(x + 2, y - 4, 8, 4);
  }
}

/**
 * Draw distant shadow figures that sway.
 */
function drawShadowFigures(ctx, gameTime, sanityPct) {
  const count = 2 + Math.floor((50 - sanityPct) / 15);
  for (let i = 0; i < count; i++) {
    const baseX = 160 + hash(i, 200) * 140;
    const swayPhase = gameTime * 0.4 + i * 1.7;
    const sway = Math.sin(swayPhase) * 2;
    const alpha = 0.15 + 0.15 * Math.sin(gameTime * 0.6 + i * 3.3);

    if (alpha <= 0.05) continue;

    const x = baseX + sway;
    const y = GROUND_Y - 25;

    ctx.fillStyle = `rgba(5,5,8,${alpha})`;

    // Head
    ctx.fillRect(x + 1, y, 3, 3);
    // Body
    ctx.fillRect(x, y + 3, 5, 10);
    // Base/cloak spread
    ctx.fillRect(x - 1, y + 11, 7, 4);
    // Legs hint
    ctx.fillRect(x + 1, y + 15, 1, 3);
    ctx.fillRect(x + 3, y + 15, 1, 3);
  }
}

/**
 * Draw pairs of eyes in the darkness.
 */
function drawEyesInDarkness(ctx, gameTime, sanityPct) {
  const count = 3 + Math.floor((30 - sanityPct) / 8);
  for (let i = 0; i < count; i++) {
    const phase = gameTime * 0.7 + i * 2.5;
    const blinkPhase = gameTime * 1.2 + i * 4.1;

    // Blink — eyes disappear briefly
    if (Math.sin(blinkPhase) > 0.92) continue;

    const alpha = Math.max(0, Math.sin(phase) * 0.8);
    if (alpha < 0.1) continue;

    const x = 120 + hash(i, 500) * 180;
    const y = 30 + hash(i, 501) * 90;
    const gap = 3 + Math.floor(hash(i, 502) * 2);

    // Reddish or white eyes
    const isRed = hash(i, 503) > 0.4;
    const color = isRed
      ? `rgba(200,40,40,${alpha})`
      : `rgba(220,220,200,${alpha})`;

    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
    ctx.fillRect(x + gap, y, 1, 1);

    // Glow
    ctx.fillStyle = isRed
      ? `rgba(200,40,40,${alpha * 0.2})`
      : `rgba(220,220,200,${alpha * 0.15})`;
    ctx.fillRect(x - 1, y - 1, 3, 3);
    ctx.fillRect(x + gap - 1, y - 1, 3, 3);
  }
}

/**
 * Draw entities that move toward the player.
 */
function drawApproachingEntities(ctx, gameTime, sanityPct) {
  const count = 1 + Math.floor((15 - sanityPct) / 5);
  for (let i = 0; i < count; i++) {
    const cycleLen = 8 + i * 3;
    const t = (gameTime % cycleLen) / cycleLen; // 0..1 approach cycle
    const alpha = Math.sin(t * Math.PI) * 0.5;

    if (alpha < 0.05) continue;

    // Approach from right side toward player
    const startX = 280 + hash(i, 600) * 30;
    const x = startX - t * (startX - 100);
    const y = GROUND_Y - 20 - hash(i, 601) * 15;

    // Scale up as it approaches
    const scale = 0.5 + t * 0.5;
    const w = Math.floor(5 * scale);
    const h = Math.floor(14 * scale);

    ctx.fillStyle = `rgba(2,2,5,${alpha})`;

    // Head
    ctx.fillRect(x, y, Math.max(1, w - 1), Math.max(1, Math.floor(h * 0.2)));
    // Body
    ctx.fillRect(x - 1, y + Math.floor(h * 0.2), w + 1, h);

    // Eyes (only when close enough)
    if (t > 0.5) {
      const eyeAlpha = (t - 0.5) * 2 * alpha;
      ctx.fillStyle = `rgba(255,50,50,${eyeAlpha})`;
      ctx.fillRect(x + 1, y + 1, 1, 1);
      ctx.fillRect(x + w - 2, y + 1, 1, 1);
    }
  }
}

/**
 * Zone-specific: faces in walls (zone 3).
 */
function drawFacesInWalls(ctx, gameTime) {
  for (let i = 0; i < 3; i++) {
    const phase = gameTime * 0.5 + i * 3.7;
    const alpha = Math.max(0, Math.sin(phase) * 0.3);
    if (alpha < 0.05) continue;

    const x = 30 + hash(i, 700) * 260;
    const y = 50 + hash(i, 701) * 60;

    ctx.fillStyle = `rgba(180,160,140,${alpha * 0.3})`;

    // Rough face shape
    ctx.fillRect(x, y, 8, 10);

    // Eye sockets
    ctx.fillStyle = `rgba(0,0,0,${alpha * 0.8})`;
    ctx.fillRect(x + 1, y + 3, 2, 2);
    ctx.fillRect(x + 5, y + 3, 2, 2);

    // Mouth — open
    ctx.fillRect(x + 2, y + 7, 4, 2);
  }
}

/**
 * Zone-specific: false UI elements (zone 4).
 */
function drawFalseUI(ctx, gameTime) {
  const phase = gameTime * 0.3;
  const alpha = Math.max(0, Math.sin(phase) * 0.6 - 0.1);
  if (alpha < 0.05) return;

  ctx.fillStyle = `rgba(200,200,200,${alpha})`;
  ctx.fillRect(100, 50, 120, 60);

  ctx.fillStyle = `rgba(40,40,40,${alpha})`;
  ctx.fillRect(102, 52, 116, 10);

  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  ctx.font = '7px monospace';
  ctx.textBaseline = 'top';
  ctx.fillText('ERROR', 105, 53);

  ctx.fillStyle = `rgba(60,60,60,${alpha})`;
  ctx.fillText('You cannot leave.', 106, 68);
  ctx.fillText('There is no exit.', 106, 80);

  // Fake OK button
  ctx.fillStyle = `rgba(180,180,180,${alpha})`;
  ctx.fillRect(140, 95, 40, 12);
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.fillText('OK', 155, 97);
}

/**
 * Zone-specific: screen inversions (zone 5) — brief flashes of inverted color patches.
 */
function drawScreenInversions(ctx, gameTime) {
  const trigger = Math.sin(gameTime * 2.1);
  if (trigger < 0.85) return;

  const alpha = (trigger - 0.85) * 6;
  ctx.save();
  ctx.globalCompositeOperation = 'difference';
  ctx.fillStyle = `rgba(255,255,255,${Math.min(1, alpha * 0.5)})`;

  const x = Math.floor(Math.sin(gameTime * 7.3) * 40 + 160);
  const y = Math.floor(Math.cos(gameTime * 5.1) * 30 + 90);
  ctx.fillRect(x - 30, y - 20, 60, 40);

  ctx.restore();
}

/**
 * Render horror entities based on sanity and zone.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state — expects state.sanity, state.maxSanity, state.zone
 * @param {number} gameTime — elapsed seconds
 */
export function renderEntities(ctx, state, gameTime) {
  const sanity = state.sanity != null ? state.sanity : 100;
  const maxSanity = state.maxSanity || 100;
  const sanityPct = (sanity / maxSanity) * 100;
  const zone = state.zone || 0;

  // Sanity < 75: shadow flickers
  if (sanityPct < 75) {
    drawShadowFlickers(ctx, gameTime);
  }

  // Sanity < 50: shadow figures
  if (sanityPct < 50) {
    drawShadowFigures(ctx, gameTime, sanityPct);
  }

  // Sanity < 30: eyes in darkness
  if (sanityPct < 30) {
    drawEyesInDarkness(ctx, gameTime, sanityPct);
  }

  // Sanity < 15: approaching entities
  if (sanityPct < 15) {
    drawApproachingEntities(ctx, gameTime, sanityPct);
  }

  // Zone-specific effects
  if (zone === 3) {
    drawFacesInWalls(ctx, gameTime);
  }
  if (zone === 4) {
    drawFalseUI(ctx, gameTime);
  }
  if (zone === 5) {
    drawScreenInversions(ctx, gameTime);
  }
}
