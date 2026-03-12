// player.js — Player character rendering for Into the Dark
// Small pixel art hooded figure ~8x12 at position x=80, y=148 (standing on ground)

const PLAYER_X = 80;
const PLAYER_Y = 148;
const SPRITE_W = 8;
const SPRITE_H = 12;

// Colors
const BODY_DARK = '#1a1a22';
const BODY_MID = '#2a2a35';
const CLOAK_EDGE = '#3a3a48';
const EYE_COLOR = '#cc4444';
const EYE_DIM = '#884444';

// Sprite data: 2D arrays of color indices (0=transparent, 1=body dark, 2=body mid, 3=cloak edge, 4=eye)
// Frame 0: walking left leg forward, facing right
const FRAME_SIDE_0 = [
  [0, 0, 1, 1, 1, 0, 0, 0],
  [0, 1, 2, 2, 2, 1, 0, 0],
  [0, 1, 2, 2, 2, 1, 0, 0],
  [0, 0, 1, 3, 1, 0, 0, 0],
  [0, 1, 1, 1, 1, 1, 0, 0],
  [0, 1, 2, 2, 2, 1, 0, 0],
  [1, 1, 2, 2, 2, 1, 3, 0],
  [1, 2, 2, 2, 2, 1, 3, 0],
  [0, 1, 2, 2, 1, 1, 0, 0],
  [0, 1, 1, 1, 1, 0, 0, 0],
  [0, 1, 0, 0, 1, 0, 0, 0],
  [0, 1, 0, 0, 0, 1, 0, 0],
];

// Frame 1: walking right leg forward, facing right
const FRAME_SIDE_1 = [
  [0, 0, 1, 1, 1, 0, 0, 0],
  [0, 1, 2, 2, 2, 1, 0, 0],
  [0, 1, 2, 2, 2, 1, 0, 0],
  [0, 0, 1, 3, 1, 0, 0, 0],
  [0, 1, 1, 1, 1, 1, 0, 0],
  [0, 1, 2, 2, 2, 1, 0, 0],
  [1, 1, 2, 2, 2, 1, 3, 0],
  [1, 2, 2, 2, 2, 1, 3, 0],
  [0, 1, 2, 2, 1, 1, 0, 0],
  [0, 0, 1, 1, 1, 0, 0, 0],
  [0, 0, 1, 0, 0, 1, 0, 0],
  [0, 1, 0, 0, 0, 1, 0, 0],
];

// Facing camera (low sanity): hooded figure with visible eyes
const FRAME_FRONT = [
  [0, 0, 1, 1, 1, 1, 0, 0],
  [0, 1, 2, 2, 2, 2, 1, 0],
  [0, 1, 4, 2, 2, 4, 1, 0],
  [0, 1, 2, 2, 2, 2, 1, 0],
  [0, 0, 1, 1, 1, 1, 0, 0],
  [0, 1, 2, 2, 2, 2, 1, 0],
  [1, 1, 2, 2, 2, 2, 1, 1],
  [1, 2, 2, 2, 2, 2, 2, 1],
  [0, 1, 2, 2, 2, 2, 1, 0],
  [0, 1, 1, 1, 1, 1, 1, 0],
  [0, 1, 0, 0, 0, 0, 1, 0],
  [0, 1, 0, 0, 0, 0, 1, 0],
];

const COLORS = [null, BODY_DARK, BODY_MID, CLOAK_EDGE, EYE_COLOR];

function drawSprite(ctx, frame, x, y, glitchIntensity, gameTime) {
  for (let row = 0; row < frame.length; row++) {
    for (let col = 0; col < frame[row].length; col++) {
      const ci = frame[row][col];
      if (ci === 0) continue;

      let px = x + col;
      let py = y + row;

      // Glitch displacement at very low sanity
      if (glitchIntensity > 0 && Math.random() < glitchIntensity * 0.3) {
        px += Math.floor((Math.random() - 0.5) * 4);
        py += Math.floor((Math.random() - 0.5) * 3);
      }

      let color = COLORS[ci];

      // Glitch color corruption
      if (glitchIntensity > 0 && ci === 4 && Math.random() < glitchIntensity * 0.5) {
        color = '#ff0000';
      }

      ctx.fillStyle = color;
      ctx.fillRect(px, py, 1, 1);
    }
  }
}

/**
 * Render the player character.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state — expects state.sanity, state.maxSanity, state.lastClickTime
 * @param {number} gameTime — elapsed seconds
 */
export function renderPlayer(ctx, state, gameTime) {
  const sanity = state.sanity != null ? state.sanity : 100;
  const maxSanity = state.maxSanity || 100;
  const sanityPct = (sanity / maxSanity) * 100;
  const lastClick = state.lastClickTime || 0;
  const timeSinceClick = gameTime - lastClick;

  // Determine if walking (clicked recently)
  const isWalking = timeSinceClick < 0.8;

  // Walking bob offset
  let bobY = 0;
  if (isWalking) {
    bobY = Math.abs(Math.sin(gameTime * 10)) < 0.5 ? -1 : 0;
  }

  const drawX = PLAYER_X;
  const drawY = PLAYER_Y + bobY;

  // Glitch intensity for very low sanity
  let glitchIntensity = 0;
  if (sanityPct < 15) {
    glitchIntensity = (15 - sanityPct) / 15;
    // Intermittent glitching
    if (Math.sin(gameTime * 5.7) > 0.3) {
      glitchIntensity *= 0.1;
    }
  }

  // Choose frame
  let frame;
  if (sanityPct < 30) {
    // Face the camera at low sanity
    frame = FRAME_FRONT;
  } else if (isWalking) {
    // Alternate walk frames
    const walkFrame = Math.floor(gameTime * 6) % 2;
    frame = walkFrame === 0 ? FRAME_SIDE_0 : FRAME_SIDE_1;
  } else {
    frame = FRAME_SIDE_0;
  }

  drawSprite(ctx, frame, drawX, drawY, glitchIntensity, gameTime);
}
