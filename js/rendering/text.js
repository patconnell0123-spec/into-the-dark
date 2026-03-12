// text.js — Text rendering utilities for Into the Dark
// All text drawn with canvas fillText using monospace font
// Every function draws a dark outline/shadow for readability on dark backgrounds

export const GLITCH_CHARS = "!@#$%^&*()_+-=[]{}|;:',.<>?/~`";

/**
 * Draw text with a dark outline for readability.
 */
export function drawText(ctx, text, x, y, color = '#fff', size = 10) {
  ctx.save();
  ctx.font = `bold ${size}px monospace`;
  ctx.textBaseline = 'top';
  // Dark outline (4 offsets + diagonal for thickness)
  ctx.fillStyle = 'rgba(0,0,0,0.9)';
  ctx.fillText(text, x - 1, y);
  ctx.fillText(text, x + 1, y);
  ctx.fillText(text, x, y - 1);
  ctx.fillText(text, x, y + 1);
  // Main text
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/**
 * Draw text centered horizontally with outline.
 */
export function drawCenteredText(ctx, text, x, y, color = '#fff', size = 10) {
  ctx.save();
  ctx.font = `bold ${size}px monospace`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.9)';
  ctx.fillText(text, x - 1, y);
  ctx.fillText(text, x + 1, y);
  ctx.fillText(text, x, y - 1);
  ctx.fillText(text, x, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/**
 * Draw text with random character replacements and position jitter.
 */
export function drawGlitchText(ctx, text, x, y, color = '#fff', size = 10, intensity = 0.5) {
  ctx.save();
  ctx.font = `bold ${size}px monospace`;
  ctx.textBaseline = 'top';

  const charWidth = ctx.measureText('M').width;

  for (let i = 0; i < text.length; i++) {
    let ch = text[i];
    if (Math.random() < intensity * 0.3) {
      ch = GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)];
    }

    const jitterX = (Math.random() - 0.5) * intensity * 3;
    const jitterY = (Math.random() - 0.5) * intensity * 3;

    const cx = x + i * charWidth + jitterX;
    const cy = y + jitterY;

    // Outline
    ctx.fillStyle = 'rgba(0,0,0,0.9)';
    ctx.fillText(ch, cx - 1, cy);
    ctx.fillText(ch, cx + 1, cy);
    ctx.fillText(ch, cx, cy - 1);
    ctx.fillText(ch, cx, cy + 1);

    if (Math.random() < intensity * 0.15) {
      ctx.fillStyle = Math.random() < 0.5 ? '#f00' : '#0ff';
    } else {
      ctx.fillStyle = color;
    }

    ctx.fillText(ch, cx, cy);
  }

  ctx.restore();
}

/**
 * Draw text with a specific alpha value and outline.
 */
export function drawFadeText(ctx, text, x, y, color = '#fff', size = 10, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.font = `bold ${size}px monospace`;
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(0,0,0,0.9)';
  ctx.fillText(text, x - 1, y);
  ctx.fillText(text, x + 1, y);
  ctx.fillText(text, x, y - 1);
  ctx.fillText(text, x, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}
