// effects.js — Post-processing effects for Into the Dark
// Vignette, scanlines, flicker, glitch, chromatic aberration, and event effects

const WIDTH = 320;
const HEIGHT = 180;

/**
 * Draw vignette overlay. Stronger at higher dread.
 */
function drawVignette(ctx, dreadFactor) {
  const intensity = 0.2 + dreadFactor * 0.35; // gentler vignette
  const grad = ctx.createRadialGradient(
    WIDTH / 2, HEIGHT / 2, WIDTH * 0.2,
    WIDTH / 2, HEIGHT / 2, WIDTH * 0.7
  );
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, `rgba(0,0,0,${intensity})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

/**
 * Draw scanlines. More visible at higher dread.
 */
function drawScanlines(ctx, dreadFactor, gameTime) {
  const alpha = 0.02 + dreadFactor * 0.04; // subtler scanlines
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  const scrollOffset = Math.floor(gameTime * 0.5) % 2;
  for (let y = scrollOffset; y < HEIGHT; y += 2) {
    ctx.fillRect(0, y, WIDTH, 1);
  }
}

/**
 * Apply flicker — random brightness variation.
 */
function applyFlicker(ctx, dreadFactor, gameTime) {
  const flickerAmount = dreadFactor * 0.05; // much subtler
  if (flickerAmount < 0.01) return;

  const noise = Math.sin(gameTime * 17.7) * Math.cos(gameTime * 11.3); // slower oscillation
  const brightness = noise * flickerAmount;

  if (brightness > 0) {
    ctx.fillStyle = `rgba(255,255,255,${brightness})`;
  } else {
    ctx.fillStyle = `rgba(0,0,0,${-brightness})`;
  }
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

/**
 * Apply glitch — horizontal strip displacement.
 */
function applyGlitch(ctx, dreadFactor, gameTime, intense) {
  const threshold = intense ? 0 : 0.5;
  if (dreadFactor < threshold && !intense) return;

  const numStrips = intense ? 6 + Math.floor(Math.random() * 8) : 1 + Math.floor(dreadFactor * 4);
  const maxOffset = intense ? 20 : Math.floor(dreadFactor * 8);

  if (maxOffset < 1) return;

  for (let i = 0; i < numStrips; i++) {
    const y = Math.floor(Math.random() * HEIGHT);
    const stripH = 1 + Math.floor(Math.random() * (intense ? 8 : 3));
    const offset = Math.floor((Math.random() - 0.5) * maxOffset * 2);

    if (offset === 0) continue;

    try {
      const imageData = ctx.getImageData(0, y, WIDTH, stripH);
      ctx.putImageData(imageData, offset, y);
    } catch (e) {
      // Fallback if getImageData fails (CORS)
      ctx.fillStyle = `rgba(0,0,0,0.3)`;
      ctx.fillRect(0, y, WIDTH, stripH);
    }
  }
}

/**
 * Apply chromatic aberration — red/blue channel offset.
 */
function applyChromaticAberration(ctx, dreadFactor, gameTime) {
  if (dreadFactor < 0.7) return;

  const offset = Math.ceil((dreadFactor - 0.7) * 10);
  if (offset < 1) return;

  try {
    const imageData = ctx.getImageData(0, 0, WIDTH, HEIGHT);
    const data = imageData.data;
    const copy = new Uint8ClampedArray(data);

    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        const idx = (y * WIDTH + x) * 4;

        // Shift red channel left
        const rxSrc = Math.min(WIDTH - 1, x + offset);
        const rIdx = (y * WIDTH + rxSrc) * 4;
        data[idx] = copy[rIdx]; // red

        // Shift blue channel right
        const bxSrc = Math.max(0, x - offset);
        const bIdx = (y * WIDTH + bxSrc) * 4;
        data[idx + 2] = copy[bIdx + 2]; // blue
      }
    }

    ctx.putImageData(imageData, 0, 0);
  } catch (e) {
    // Fallback: tinted overlays
    ctx.save();
    ctx.globalAlpha = 0.05 * (dreadFactor - 0.7) * 3;
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(offset, 0, WIDTH, HEIGHT);
    ctx.fillStyle = '#0000ff';
    ctx.fillRect(-offset, 0, WIDTH, HEIGHT);
    ctx.restore();
  }
}

// --- Event-specific effects ---

/**
 * Rapid brightness oscillation.
 */
function effectFlicker(ctx, gameTime) {
  const flash = Math.sin(gameTime * 12) > 0.5 ? 0.1 : 0; // slower, dimmer
  ctx.fillStyle = `rgba(255,255,255,${flash})`;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

/**
 * Intense glitch strips.
 */
function effectGlitch(ctx, gameTime) {
  applyGlitch(ctx, 1, gameTime, true);
}

/**
 * Large horizontal displacement — screen tear.
 */
function effectScreenTear(ctx, gameTime) {
  const tearY = Math.floor(HEIGHT * (0.3 + 0.4 * Math.sin(gameTime * 3)));
  const tearH = 5 + Math.floor(Math.random() * 15);
  const tearOffset = Math.floor((Math.random() - 0.5) * 40);

  try {
    const strip = ctx.getImageData(0, tearY, WIDTH, tearH);
    ctx.putImageData(strip, tearOffset, tearY);
  } catch (e) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, tearY, WIDTH, tearH);
  }

  // Additional smaller tears
  for (let i = 0; i < 3; i++) {
    const sy = Math.floor(Math.random() * HEIGHT);
    const sh = 1 + Math.floor(Math.random() * 3);
    const so = Math.floor((Math.random() - 0.5) * 20);
    try {
      const s = ctx.getImageData(0, sy, WIDTH, sh);
      ctx.putImageData(s, so, sy);
    } catch (e) { /* noop */ }
  }
}

/**
 * Invert the entire canvas colors.
 */
function effectInvertColors(ctx) {
  ctx.save();
  ctx.globalCompositeOperation = 'difference';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.restore();
}

/**
 * Draw a fake error dialog box.
 */
function effectFakeError(ctx, gameTime) {
  const alpha = Math.min(1, 0.5 + Math.sin(gameTime * 2) * 0.5);

  // Dialog background
  ctx.fillStyle = `rgba(192,192,192,${alpha})`;
  ctx.fillRect(80, 50, 160, 80);

  // Title bar
  ctx.fillStyle = `rgba(0,0,128,${alpha})`;
  ctx.fillRect(80, 50, 160, 14);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '8px monospace';
  ctx.textBaseline = 'top';

  // Title
  ctx.fillStyle = '#ffffff';
  ctx.fillText('FATAL ERROR', 85, 53);

  // Close button
  ctx.fillStyle = '#c0c0c0';
  ctx.fillRect(224, 52, 12, 10);
  ctx.fillStyle = '#000000';
  ctx.fillText('X', 227, 53);

  // Error text
  ctx.fillStyle = '#000000';
  ctx.fillText('Something is wrong', 90, 72);
  ctx.fillText('with you.', 90, 84);
  ctx.fillText('Do not look behind', 90, 100);

  // OK button
  ctx.fillStyle = '#c0c0c0';
  ctx.fillRect(140, 115, 40, 12);
  ctx.strokeStyle = `rgba(0,0,0,${alpha})`;
  ctx.strokeRect(140, 115, 40, 12);
  ctx.fillStyle = '#000000';
  ctx.fillText('OK', 155, 117);

  ctx.restore();
}

/**
 * Flash black briefly as if the game crashed.
 */
function effectFakeClose(ctx, gameTime) {
  // Brief black-out, not prolonged
  const flashPhase = (gameTime * 2) % 3;
  if (flashPhase < 0.5) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}

/**
 * Render all ambient post-processing effects.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state — expects state.sanity, state.maxSanity
 * @param {number} gameTime
 */
export function renderEffects(ctx, state, gameTime) {
  const sanity = state.sanity != null ? state.sanity : 100;
  const maxSanity = state.maxSanity || 100;
  let dreadFactor = 1 - sanity / maxSanity;
  const activeEvent = state.activeEvent || null;

  // Night Vision reduces dread factor
  const horrorReduction = state.horrorReduction || 0;
  if (horrorReduction > 0) {
    dreadFactor *= (1 - Math.min(horrorReduction, 0.9));
  }

  applyPostProcessing(ctx, dreadFactor, gameTime, activeEvent);
}

/**
 * Main post-processing pass.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} dreadFactor — 0 (sane) to 1 (insane)
 * @param {number} gameTime
 * @param {string|null} activeEvent — name of active event effect
 */
export function applyPostProcessing(ctx, dreadFactor, gameTime, activeEvent) {
  // Ambient effects, scaled by dread
  drawVignette(ctx, dreadFactor);
  drawScanlines(ctx, dreadFactor, gameTime);
  applyFlicker(ctx, dreadFactor, gameTime);

  // Glitch at high dread only, less frequent
  if (dreadFactor > 0.65) {
    if (Math.sin(gameTime * 2.5) > 0.92) {
      applyGlitch(ctx, dreadFactor, gameTime, false);
    }
  }

  // Chromatic aberration at high dread
  applyChromaticAberration(ctx, dreadFactor, gameTime);

  // Event-specific effects
  if (activeEvent) {
    switch (activeEvent) {
      case 'flicker':
        effectFlicker(ctx, gameTime);
        break;
      case 'glitch':
        effectGlitch(ctx, gameTime);
        break;
      case 'screenTear':
        effectScreenTear(ctx, gameTime);
        break;
      case 'invertColors':
        effectInvertColors(ctx);
        break;
      case 'fakeError':
        effectFakeError(ctx, gameTime);
        break;
      case 'fakeClose':
        effectFakeClose(ctx, gameTime);
        break;
      // 'shake' is handled by the camera module
    }
  }
}
