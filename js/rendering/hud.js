// hud.js — HUD rendering for Into the Dark
// Internal resolution: 320x180

import { drawText, drawCenteredText, drawGlitchText, drawFadeText } from './text.js';

const WIDTH = 320;
const HEIGHT = 180;

// Layout constants — new layout:
// Top-left: steps/distance
// Top-right: upgrade panel
// Left side: sanity bar
// Bottom-left: inventory
// Bottom-center: encounter UI (prominent, in walk area)
// Center-right: prestige button

const SANITY_BAR_X = 4;
const SANITY_BAR_Y = 26;
const SANITY_BAR_W = 8;
const SANITY_BAR_H = 55;

// Upgrade panel — top-right
const UPGRADE_PANEL_X = 170;
const UPGRADE_PANEL_Y = 2;
const UPGRADE_PANEL_W = 148;
const UPGRADE_PANEL_H = 92;
const UPGRADE_ROW_H = 18;
const UPGRADE_BUY_BTN_W = 24;

// Inventory — bottom-left
const INVENTORY_X = 4;
const INVENTORY_Y = 140;
const INVENTORY_SLOT_W = 46;
const INVENTORY_SLOT_H = 11;

// Prestige button — center-right
const PRESTIGE_BTN_X = 210;
const PRESTIGE_BTN_Y = 98;
const PRESTIGE_BTN_W = 100;
const PRESTIGE_BTN_H = 14;

// Prestige shop panel
const PRESTIGE_SHOP_X = 170;
const PRESTIGE_SHOP_Y = 98;
const PRESTIGE_SHOP_W = 148;
const PRESTIGE_SHOP_H = 78;

// Module state
let upgradeScrollOffset = 0;
let prestigeShopOpen = false;

/**
 * Get sanity bar color based on percentage.
 */
function sanityColor(pct) {
  if (pct > 60) return '#44cc44';
  if (pct > 30) return '#cccc44';
  return '#cc4444';
}

/**
 * Format large numbers with k/M/B suffixes.
 */
function formatNumber(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'k';
  return String(Math.floor(n));
}

/**
 * Possibly glitch a text value at low sanity.
 */
function glitchValue(text, sanityPct, gameTime) {
  if (sanityPct > 30) return text;
  if (Math.sin(gameTime * 7.3) > 0.7) {
    return text.replace(/[0-9]/g, (match) =>
      Math.random() < 0.4 ? String(Math.floor(Math.random() * 10)) : match
    );
  }
  return text;
}

/**
 * Render the HUD.
 */
export function renderHUD(ctx, state, gameTime) {
  const sanity = state.sanity != null ? state.sanity : 100;
  const maxSanity = state.maxSanity || 100;
  const sanityPct = (sanity / maxSanity) * 100;
  const steps = state.steps || 0;
  const distance = state.distance || 0;
  const zone = state.zone || 0;
  const zoneName = state.zoneName || `Zone ${zone}`;
  const zoneProgress = state.zoneProgress || 0;
  const upgrades = state.upgrades || [];
  const inventory = state.inventory || [];
  const encounter = state.encounter || null;
  const achievement = state.achievement || null;
  const prestigeAvailable = state.prestigeAvailable || false;
  const activeBuffs = state.activeBuffs || [];
  const echoShards = state.echoShards || 0;
  const stepsPerSec = state.stepsPerSec || 0;
  const clickRate = state.clickRate || 0;
  const collapseNotification = state.collapseNotification || null;
  const prestigeUpgrades = state.prestigeUpgrades || [];

  const useGlitch = sanityPct < 25;
  const glitchI = useGlitch ? (25 - sanityPct) / 25 : 0;

  // HUD displacement at low sanity
  let hudOffX = 0;
  let hudOffY = 0;
  if (useGlitch && Math.sin(gameTime * 11) > 0.85) {
    hudOffX = Math.floor((Math.random() - 0.5) * 4);
    hudOffY = Math.floor((Math.random() - 0.5) * 2);
  }

  const stepsStr = glitchValue(formatNumber(steps), sanityPct, gameTime);
  const distStr = glitchValue(formatNumber(distance), sanityPct, gameTime);

  // --- Top-left: Step counter and distance (larger font) ---
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(13, 1, 100, 22);

  if (useGlitch && Math.sin(gameTime * 5) > 0.6) {
    drawGlitchText(ctx, `Steps: ${stepsStr}`, 16 + hudOffX, 2 + hudOffY, '#eee', 10, glitchI);
    drawGlitchText(ctx, `Dist: ${distStr}`, 16 + hudOffX, 13 + hudOffY, '#bbb', 9, glitchI);
  } else {
    drawText(ctx, `Steps: ${stepsStr}`, 16 + hudOffX, 2 + hudOffY, '#eee', 10);
    drawText(ctx, `Dist: ${distStr}`, 16 + hudOffX, 13 + hudOffY, '#bbb', 9);
  }

  // Steps/sec display below counter
  if (stepsPerSec > 0 || clickRate > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(13, 23, 100, 9);
    const rateStr = `${clickRate.toFixed(1)}c/s +${formatNumber(stepsPerSec)}/s`;
    drawText(ctx, rateStr, 16, 24, '#888', 7);
  }

  // --- Left side: Sanity bar (vertical) with percentage ---
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(SANITY_BAR_X - 1, SANITY_BAR_Y - 1, SANITY_BAR_W + 2, SANITY_BAR_H + 2);

  const fillH = Math.floor(SANITY_BAR_H * (sanity / maxSanity));
  const barColor = sanityColor(sanityPct);

  let barAlpha = 1;
  if (sanityPct < 30) {
    barAlpha = 0.6 + 0.4 * Math.abs(Math.sin(gameTime * 4));
  }

  ctx.fillStyle = barColor;
  ctx.globalAlpha = barAlpha;
  ctx.fillRect(SANITY_BAR_X, SANITY_BAR_Y + SANITY_BAR_H - fillH, SANITY_BAR_W, fillH);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(SANITY_BAR_X, SANITY_BAR_Y, SANITY_BAR_W, SANITY_BAR_H);

  drawText(ctx, 'S', SANITY_BAR_X + 1, SANITY_BAR_Y - 10, '#bbb', 8);

  // Sanity percentage below bar
  const sanityStr = Math.floor(sanityPct) + '%';
  drawText(ctx, sanityStr, SANITY_BAR_X - 1, SANITY_BAR_Y + SANITY_BAR_H + 3, '#aaa', 7);

  // Active buffs shown as small icons near sanity bar
  if (activeBuffs.length > 0) {
    const buffStartY = SANITY_BAR_Y + SANITY_BAR_H + 14;
    for (let i = 0; i < Math.min(activeBuffs.length, 4); i++) {
      const buff = activeBuffs[i];
      const buffY = buffStartY + i * 9;
      const buffColor = getBuffColor(buff.type);
      const buffLabel = getBuffLabel(buff.type);
      const remaining = Math.ceil(buff.remaining || 0);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(2, buffY, 20, 8);
      drawText(ctx, `${buffLabel}${remaining}`, 3, buffY, buffColor, 7);
    }
  }

  // --- Zone name below top-left stats ---
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(13, 33, 100, 10);
  drawText(ctx, zoneName, 16, 34, '#ddd', 8);

  // Zone progress bar
  const progBarX = 16;
  const progBarW = 92;
  const progBarH = 3;
  const progBarY = 43;
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(progBarX, progBarY, progBarW, progBarH);
  ctx.fillStyle = '#999';
  ctx.fillRect(progBarX, progBarY, Math.floor(progBarW * zoneProgress), progBarH);

  // --- Top-right: Upgrade panel ---
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.fillRect(UPGRADE_PANEL_X, UPGRADE_PANEL_Y, UPGRADE_PANEL_W, UPGRADE_PANEL_H);
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.strokeRect(UPGRADE_PANEL_X, UPGRADE_PANEL_Y, UPGRADE_PANEL_W, UPGRADE_PANEL_H);

  drawText(ctx, 'UPGRADES', UPGRADE_PANEL_X + 3, UPGRADE_PANEL_Y + 2, '#aaa', 8);

  // Clip to panel area for scrolling content
  ctx.save();
  ctx.beginPath();
  ctx.rect(UPGRADE_PANEL_X, UPGRADE_PANEL_Y + 12, UPGRADE_PANEL_W, UPGRADE_PANEL_H - 12);
  ctx.clip();

  const visibleStart = UPGRADE_PANEL_Y + 13;
  for (let i = 0; i < upgrades.length; i++) {
    const upg = upgrades[i];
    const rowY = visibleStart + i * UPGRADE_ROW_H - upgradeScrollOffset;

    if (rowY + UPGRADE_ROW_H < visibleStart || rowY > UPGRADE_PANEL_Y + UPGRADE_PANEL_H) continue;

    const canAfford = steps >= (upg.cost || 0);
    const maxed = upg.maxLevel && upg.level >= upg.maxLevel;

    // Row background
    ctx.fillStyle = canAfford && !maxed ? 'rgba(40,70,40,0.5)' : 'rgba(25,25,25,0.4)';
    ctx.fillRect(UPGRADE_PANEL_X + 1, rowY, UPGRADE_PANEL_W - 2, UPGRADE_ROW_H - 1);

    // Separator line
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(UPGRADE_PANEL_X + 2, rowY + UPGRADE_ROW_H - 1, UPGRADE_PANEL_W - 4, 1);

    // Name
    const nameColor = canAfford && !maxed ? '#cfc' : maxed ? '#666' : '#999';
    drawText(ctx, upg.name || '???', UPGRADE_PANEL_X + 4, rowY + 1, nameColor, 8);

    // Cost and level
    const levelStr = upg.maxLevel ? `${upg.level || 0}/${upg.maxLevel}` : `Lv${upg.level || 0}`;
    const costStr = maxed ? 'MAX' : formatNumber(upg.cost || 0);
    drawText(ctx, costStr, UPGRADE_PANEL_X + 4, rowY + 10, '#bbb', 7);
    drawText(ctx, levelStr, UPGRADE_PANEL_X + 65, rowY + 10, '#bbb', 7);

    // Buy button
    if (!maxed) {
      const btnX = UPGRADE_PANEL_X + UPGRADE_PANEL_W - UPGRADE_BUY_BTN_W - 4;
      const btnY = rowY + 3;
      const btnH = UPGRADE_ROW_H - 6;
      ctx.fillStyle = canAfford ? 'rgba(50,130,50,0.8)' : 'rgba(50,50,50,0.5)';
      ctx.fillRect(btnX, btnY, UPGRADE_BUY_BTN_W, btnH);
      ctx.strokeStyle = canAfford ? 'rgba(100,200,100,0.4)' : 'rgba(80,80,80,0.3)';
      ctx.strokeRect(btnX, btnY, UPGRADE_BUY_BTN_W, btnH);
      drawText(ctx, 'BUY', btnX + 4, btnY + 1, canAfford ? '#fff' : '#666', 8);
    }
  }

  ctx.restore();

  // Scroll indicators
  if (upgradeScrollOffset > 0) {
    drawText(ctx, '^', UPGRADE_PANEL_X + UPGRADE_PANEL_W - 10, UPGRADE_PANEL_Y + 2, '#888', 8);
  }
  const maxScroll = Math.max(0, upgrades.length * UPGRADE_ROW_H - (UPGRADE_PANEL_H - 13));
  if (upgradeScrollOffset < maxScroll) {
    drawText(ctx, 'v', UPGRADE_PANEL_X + UPGRADE_PANEL_W - 10, UPGRADE_PANEL_Y + UPGRADE_PANEL_H - 10, '#888', 8);
  }

  // --- Bottom-left: Inventory slots (3x2 grid) ---
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(INVENTORY_X, INVENTORY_Y - 1, 146, 10);
  drawText(ctx, 'ITEMS', INVENTORY_X + 3, INVENTORY_Y, '#aaa', 8);

  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const slotX = INVENTORY_X + col * (INVENTORY_SLOT_W + 2);
    const slotY = INVENTORY_Y + 11 + row * (INVENTORY_SLOT_H + 2);
    const item = inventory[i] || null;

    ctx.fillStyle = item ? 'rgba(40,40,65,0.7)' : 'rgba(15,15,15,0.4)';
    ctx.fillRect(slotX, slotY, INVENTORY_SLOT_W, INVENTORY_SLOT_H);
    ctx.strokeStyle = item ? 'rgba(100,100,200,0.3)' : 'rgba(255,255,255,0.1)';
    ctx.strokeRect(slotX, slotY, INVENTORY_SLOT_W, INVENTORY_SLOT_H);

    if (item) {
      const abbr = (item.name || '???').substring(0, 6);
      drawText(ctx, abbr, slotX + 2, slotY + 2, '#ccf', 7);
    }
  }

  // --- Encounter UI (center area, prominent) ---
  if (encounter && encounter.active) {
    renderEncounterUI(ctx, encounter, gameTime);
  }

  // --- Achievement notification ---
  if (achievement && achievement.text) {
    const elapsed = achievement.elapsed || 0;
    const duration = achievement.duration || 3;
    const pct = elapsed / duration;

    let y;
    let alpha;
    if (pct < 0.2) {
      y = -16 + (pct / 0.2) * 16;
      alpha = pct / 0.2;
    } else if (pct < 0.7) {
      y = 0;
      alpha = 1;
    } else {
      y = 0;
      alpha = 1 - (pct - 0.7) / 0.3;
    }

    if (alpha > 0) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = 'rgba(60,45,15,0.9)';
      ctx.fillRect(60, y, 200, 16);
      ctx.strokeStyle = 'rgba(200,180,80,0.6)';
      ctx.strokeRect(60, y, 200, 16);
      drawCenteredText(ctx, achievement.text, 160, y + 3, '#fda', 8);
      ctx.restore();
    }
  }

  // --- Collapse notification ---
  if (collapseNotification) {
    const elapsed = collapseNotification.elapsed || 0;
    const duration = collapseNotification.duration || 2;
    const alpha = Math.max(0, 1 - elapsed / duration);
    if (alpha > 0) {
      ctx.save();
      ctx.globalAlpha = alpha;
      // Red flash overlay
      ctx.fillStyle = `rgba(200,20,20,${0.3 * alpha})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      // Text
      drawCenteredText(ctx, 'SANITY COLLAPSED', WIDTH / 2, 70, '#ff3333', 12);
      const lossStr = `-${formatNumber(collapseNotification.distanceLost)} dist`;
      drawCenteredText(ctx, lossStr, WIDTH / 2, 85, '#ff8888', 9);
      ctx.restore();
    }
  }

  // --- Prestige button / shop ---
  if (prestigeShopOpen && (echoShards > 0 || prestigeAvailable)) {
    renderPrestigeShop(ctx, state, gameTime);
  } else if (prestigeAvailable || echoShards > 0) {
    const glow = 0.5 + 0.5 * Math.sin(gameTime * 3);
    ctx.fillStyle = `rgba(100,60,180,${0.5 + glow * 0.3})`;
    ctx.fillRect(PRESTIGE_BTN_X, PRESTIGE_BTN_Y, PRESTIGE_BTN_W, PRESTIGE_BTN_H);
    ctx.strokeStyle = `rgba(180,140,255,${0.4 + glow * 0.4})`;
    ctx.strokeRect(PRESTIGE_BTN_X, PRESTIGE_BTN_Y, PRESTIGE_BTN_W, PRESTIGE_BTN_H);

    if (prestigeAvailable) {
      const shardPreview = state.prestigeShardPreview || 0;
      drawCenteredText(ctx, `PRESTIGE (+${shardPreview})`, PRESTIGE_BTN_X + PRESTIGE_BTN_W / 2, PRESTIGE_BTN_Y + 3, '#edf', 8);
    } else {
      drawCenteredText(ctx, `SHARDS: ${echoShards}`, PRESTIGE_BTN_X + PRESTIGE_BTN_W / 2, PRESTIGE_BTN_Y + 3, '#caf', 8);
    }
  }

  // --- Low sanity HUD flicker ---
  if (sanityPct < 20 && Math.sin(gameTime * 13.7) > 0.9) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    const flickY = Math.floor(Math.random() * HEIGHT);
    ctx.fillRect(0, flickY, WIDTH, 2 + Math.floor(Math.random() * 4));
  }
}

/**
 * Render encounter UI with enhanced visual feedback.
 */
function renderEncounterUI(ctx, encounter, gameTime) {
  const encX = 30;
  const encY = 50;
  const encW = 130;
  const encH = 65;

  ctx.fillStyle = 'rgba(0,0,0,0.9)';
  ctx.fillRect(encX, encY, encW, encH);
  ctx.strokeStyle = 'rgba(200,60,60,0.7)';
  ctx.strokeRect(encX, encY, encW, encH);
  ctx.strokeRect(encX - 1, encY - 1, encW + 2, encH + 2);

  drawCenteredText(ctx, encounter.name || 'ENCOUNTER', encX + encW / 2, encY + 3, '#f55', 9);

  // Timer bar
  if (encounter.timer != null && encounter.timerMax) {
    const timerPct = encounter.timer / encounter.timerMax;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(encX + 5, encY + 15, encW - 10, 5);
    ctx.fillStyle = timerPct > 0.3 ? '#c84' : '#c44';
    ctx.fillRect(encX + 5, encY + 15, Math.floor((encW - 10) * timerPct), 5);
  }

  // Type-specific feedback
  switch (encounter.type) {
    case 'stealth': {
      const rate = encounter.rate || 0;
      const isSafe = rate <= 0.5;
      const isPulsing = rate > 0.5;

      // Pulsing red border when clicking too fast
      if (isPulsing) {
        const pulse = 0.5 + 0.5 * Math.sin(gameTime * 10);
        ctx.strokeStyle = `rgba(255,40,40,${pulse})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(encX - 2, encY - 2, encW + 4, encH + 4);
        ctx.lineWidth = 1;
        drawCenteredText(ctx, 'SLOW DOWN!', encX + encW / 2, encY + 24, '#ff4444', 10);
      } else if (isSafe) {
        // Green tint when safe
        ctx.fillStyle = 'rgba(40,120,40,0.15)';
        ctx.fillRect(encX + 1, encY + 1, encW - 2, encH - 2);
        drawCenteredText(ctx, 'SAFE', encX + encW / 2, encY + 24, '#44ff44', 10);
      }

      // Speed meter
      const meterW = encW - 20;
      const meterY = encY + 40;
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(encX + 10, meterY, meterW, 7);
      ctx.fillStyle = 'rgba(40,120,40,0.45)';
      ctx.fillRect(encX + 10, meterY, Math.floor(meterW * 0.5), 7);
      const needleX = encX + 10 + Math.floor(meterW * Math.min(1, rate));
      ctx.fillStyle = isSafe ? '#4c4' : '#c44';
      ctx.fillRect(needleX, meterY - 1, 2, 9);

      drawCenteredText(ctx, encounter.instructions || '', encX + encW / 2, encY + 52, '#ddd', 7);
      break;
    }

    case 'bridge': {
      const clicks = encounter.clicks || 0;
      const needed = encounter.clicksNeeded || 10;
      const timerPct = (encounter.timer || 0) / (encounter.timerMax || 1);

      // Urgency flashing at screen edges
      if (timerPct < 0.5) {
        const urgency = (0.5 - timerPct) * 2;
        const flash = 0.3 + 0.7 * Math.abs(Math.sin(gameTime * (8 + urgency * 10)));
        ctx.fillStyle = `rgba(255,100,20,${flash * urgency * 0.3})`;
        ctx.fillRect(0, 0, 4, HEIGHT);
        ctx.fillRect(WIDTH - 4, 0, 4, HEIGHT);
      }

      // Frantic text
      let clickText = 'CLICK FASTER!';
      let textColor = '#fc8';
      if (timerPct < 0.3) {
        clickText = 'CLICK FASTER!!!';
        textColor = '#ff4444';
      } else if (timerPct < 0.5) {
        clickText = 'CLICK FASTER!!';
        textColor = '#ff8844';
      }
      drawCenteredText(ctx, clickText, encX + encW / 2, encY + 24, textColor, 9);
      drawCenteredText(ctx, `${clicks}/${needed} clicks`, encX + encW / 2, encY + 38, '#fc8', 10);
      break;
    }

    case 'horde': {
      // Speed meter bar with color gradient
      const progress = encounter.progress || 0;
      const meterX = encX + 8;
      const meterY = encY + 28;
      const meterW = encW - 16;
      const meterH = 10;

      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(meterX, meterY, meterW, meterH);

      // Color gradient: red -> yellow -> green
      let meterColor;
      if (progress < 0.5) {
        meterColor = `rgb(${200}, ${Math.floor(progress * 2 * 200)}, 40)`;
      } else {
        meterColor = `rgb(${Math.floor((1 - progress) * 2 * 200)}, 200, 40)`;
      }
      ctx.fillStyle = meterColor;
      ctx.fillRect(meterX, meterY, Math.floor(meterW * Math.min(1, progress)), meterH);
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.strokeRect(meterX, meterY, meterW, meterH);

      const pctText = Math.floor(progress * 100) + '%';
      drawCenteredText(ctx, pctText, encX + encW / 2, meterY + 1, '#fff', 8);

      drawCenteredText(ctx, encounter.instructions || '', encX + encW / 2, encY + 44, '#ddd', 7);
      break;
    }

    case 'reversed': {
      // Bold "DO NOT CLICK" with danger-red tint
      const dangerIntensity = encounter.clicks ? Math.min(1, encounter.clicks / 5) : 0;

      // Red screen tint that intensifies on each click
      if (dangerIntensity > 0) {
        ctx.fillStyle = `rgba(200,20,20,${dangerIntensity * 0.2})`;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }

      const pulse = 0.7 + 0.3 * Math.sin(gameTime * 4);
      drawCenteredText(ctx, 'DO NOT CLICK', encX + encW / 2, encY + 26, `rgba(255,60,60,${pulse})`, 11);
      drawCenteredText(ctx, encounter.instructions || '', encX + encW / 2, encY + 44, '#ddd', 7);

      // Counter display
      const counter = encounter.counter || 0;
      drawCenteredText(ctx, `${counter}/10`, encX + encW / 2, encY + 54, '#f88', 8);
      break;
    }

    case 'doppelganger': {
      // Show L/R pattern clearly
      const pattern = encounter.pattern || [];
      const patternIndex = encounter.patternIndex || 0;

      drawCenteredText(ctx, 'Match the Pattern!', encX + encW / 2, encY + 22, '#ddd', 8);

      const patternY = encY + 35;
      const totalW = pattern.length * 18;
      const startX = encX + (encW - totalW) / 2;

      for (let i = 0; i < pattern.length; i++) {
        const px = startX + i * 18;
        const isCurrent = i === patternIndex;
        const isDone = i < patternIndex;
        const dir = pattern[i];

        // Background
        if (isDone) {
          ctx.fillStyle = 'rgba(40,120,40,0.6)';
        } else if (isCurrent) {
          const pulse = 0.6 + 0.4 * Math.sin(gameTime * 6);
          ctx.fillStyle = `rgba(200,180,60,${pulse})`;
        } else {
          ctx.fillStyle = 'rgba(60,60,60,0.5)';
        }
        ctx.fillRect(px, patternY, 15, 15);
        ctx.strokeStyle = isCurrent ? '#fff' : 'rgba(255,255,255,0.2)';
        ctx.strokeRect(px, patternY, 15, 15);

        const color = isDone ? '#8f8' : isCurrent ? '#ff8' : '#888';
        drawCenteredText(ctx, dir, px + 7, patternY + 3, color, 9);
      }

      drawCenteredText(ctx, 'Click LEFT or RIGHT', encX + encW / 2, encY + 55, '#aaa', 7);
      break;
    }

    default:
      drawCenteredText(ctx, encounter.instructions || '', encX + encW / 2, encY + 30, '#ddd', 8);
  }
}

/**
 * Render the prestige shop panel.
 */
function renderPrestigeShop(ctx, state, gameTime) {
  const echoShards = state.echoShards || 0;
  const prestigeAvailable = state.prestigeAvailable || false;
  const prestigeUpgrades = state.prestigeUpgrades || [];

  ctx.fillStyle = 'rgba(20,10,40,0.92)';
  ctx.fillRect(PRESTIGE_SHOP_X, PRESTIGE_SHOP_Y, PRESTIGE_SHOP_W, PRESTIGE_SHOP_H);
  ctx.strokeStyle = 'rgba(180,140,255,0.5)';
  ctx.strokeRect(PRESTIGE_SHOP_X, PRESTIGE_SHOP_Y, PRESTIGE_SHOP_W, PRESTIGE_SHOP_H);

  drawText(ctx, `ECHO SHARDS: ${echoShards}`, PRESTIGE_SHOP_X + 4, PRESTIGE_SHOP_Y + 2, '#caf', 8);

  // Close button
  drawText(ctx, 'X', PRESTIGE_SHOP_X + PRESTIGE_SHOP_W - 10, PRESTIGE_SHOP_Y + 2, '#888', 8);

  // Prestige upgrades list
  for (let i = 0; i < prestigeUpgrades.length; i++) {
    const pu = prestigeUpgrades[i];
    const rowY = PRESTIGE_SHOP_Y + 14 + i * 12;

    const maxed = pu.level >= pu.maxLevel;
    const canAfford = !maxed && echoShards >= pu.cost;

    ctx.fillStyle = canAfford ? 'rgba(60,40,100,0.5)' : 'rgba(25,15,40,0.4)';
    ctx.fillRect(PRESTIGE_SHOP_X + 2, rowY, PRESTIGE_SHOP_W - 4, 11);

    const nameColor = canAfford ? '#daf' : maxed ? '#666' : '#999';
    drawText(ctx, pu.name, PRESTIGE_SHOP_X + 4, rowY + 1, nameColor, 7);

    const levelStr = `${pu.level}/${pu.maxLevel}`;
    const costStr = maxed ? 'MAX' : `${pu.cost}`;
    drawText(ctx, costStr, PRESTIGE_SHOP_X + 90, rowY + 1, '#bbb', 7);
    drawText(ctx, levelStr, PRESTIGE_SHOP_X + 115, rowY + 1, '#bbb', 7);

    // Buy button
    if (!maxed) {
      const btnX = PRESTIGE_SHOP_X + PRESTIGE_SHOP_W - 20;
      ctx.fillStyle = canAfford ? 'rgba(80,50,160,0.8)' : 'rgba(40,30,60,0.5)';
      ctx.fillRect(btnX, rowY + 1, 16, 9);
      drawText(ctx, '+', btnX + 4, rowY + 1, canAfford ? '#fff' : '#666', 7);
    }
  }

  // Prestige button at bottom of shop
  if (prestigeAvailable) {
    const btnY = PRESTIGE_SHOP_Y + PRESTIGE_SHOP_H - 14;
    const glow = 0.5 + 0.5 * Math.sin(gameTime * 3);
    ctx.fillStyle = `rgba(100,60,180,${0.6 + glow * 0.3})`;
    ctx.fillRect(PRESTIGE_SHOP_X + 20, btnY, PRESTIGE_SHOP_W - 40, 12);
    ctx.strokeStyle = `rgba(180,140,255,${0.4 + glow * 0.4})`;
    ctx.strokeRect(PRESTIGE_SHOP_X + 20, btnY, PRESTIGE_SHOP_W - 40, 12);
    const shardPreview = state.prestigeShardPreview || 0;
    drawCenteredText(ctx, `PRESTIGE (+${shardPreview})`, PRESTIGE_SHOP_X + PRESTIGE_SHOP_W / 2, btnY + 2, '#edf', 8);
  }
}

/**
 * Get buff display color.
 */
function getBuffColor(type) {
  switch (type) {
    case 'haltDecay': return '#4f4';
    case 'reduceEvents': return '#fa4';
    case 'doubleSteps': return '#4af';
    case 'sanityImmunity': return '#ff4';
    case 'upgradeBoost': return '#f4f';
    default: return '#aaa';
  }
}

/**
 * Get buff display label (short).
 */
function getBuffLabel(type) {
  switch (type) {
    case 'haltDecay': return 'HD';
    case 'reduceEvents': return 'RE';
    case 'doubleSteps': return '2x';
    case 'sanityImmunity': return 'SI';
    case 'upgradeBoost': return '3x';
    default: return '??';
  }
}

/**
 * Handle a click on the HUD.
 */
export function handleClick(x, y, state) {
  const upgrades = state.upgrades || [];
  const inventory = state.inventory || [];
  const prestigeAvailable = state.prestigeAvailable || false;
  const echoShards = state.echoShards || 0;
  const prestigeUpgrades = state.prestigeUpgrades || [];

  // Check prestige shop interactions
  if (prestigeShopOpen && x >= PRESTIGE_SHOP_X && x <= PRESTIGE_SHOP_X + PRESTIGE_SHOP_W &&
      y >= PRESTIGE_SHOP_Y && y <= PRESTIGE_SHOP_Y + PRESTIGE_SHOP_H) {

    // Close button
    if (x >= PRESTIGE_SHOP_X + PRESTIGE_SHOP_W - 14 && y <= PRESTIGE_SHOP_Y + 12) {
      prestigeShopOpen = false;
      return { action: 'none' };
    }

    // Prestige upgrade buy buttons
    for (let i = 0; i < prestigeUpgrades.length; i++) {
      const pu = prestigeUpgrades[i];
      const rowY = PRESTIGE_SHOP_Y + 14 + i * 12;
      const btnX = PRESTIGE_SHOP_X + PRESTIGE_SHOP_W - 20;

      if (x >= btnX && x <= btnX + 16 && y >= rowY && y <= rowY + 11) {
        if (pu.level < pu.maxLevel && echoShards >= pu.cost) {
          return { action: 'buyPrestigeUpgrade', data: { id: pu.id } };
        }
        return { action: 'none' };
      }
    }

    // Prestige button at bottom of shop
    if (prestigeAvailable) {
      const btnY = PRESTIGE_SHOP_Y + PRESTIGE_SHOP_H - 14;
      if (x >= PRESTIGE_SHOP_X + 20 && x <= PRESTIGE_SHOP_X + PRESTIGE_SHOP_W - 20 &&
          y >= btnY && y <= btnY + 12) {
        return { action: 'prestige', data: {} };
      }
    }

    return { action: 'none' };
  }

  // Check prestige button / shop toggle
  if ((prestigeAvailable || echoShards > 0) && !prestigeShopOpen &&
      x >= PRESTIGE_BTN_X && x <= PRESTIGE_BTN_X + PRESTIGE_BTN_W &&
      y >= PRESTIGE_BTN_Y && y <= PRESTIGE_BTN_Y + PRESTIGE_BTN_H) {
    prestigeShopOpen = true;
    return { action: 'none' };
  }

  // Check upgrade buy buttons
  if (isUpgradePanelArea(x, y)) {
    const visibleStart = UPGRADE_PANEL_Y + 13;
    for (let i = 0; i < upgrades.length; i++) {
      const upg = upgrades[i];
      const rowY = visibleStart + i * UPGRADE_ROW_H - upgradeScrollOffset;

      const btnX = UPGRADE_PANEL_X + UPGRADE_PANEL_W - UPGRADE_BUY_BTN_W - 4;
      const btnY = rowY + 3;
      const btnH = UPGRADE_ROW_H - 6;

      if (x >= btnX && x <= btnX + UPGRADE_BUY_BTN_W &&
          y >= btnY && y <= btnY + btnH) {
        const maxed = upg.maxLevel && upg.level >= upg.maxLevel;
        if (!maxed) {
          return { action: 'buyUpgrade', data: { index: i, id: upg.id } };
        }
      }
    }
    return null;
  }

  // Check inventory slots (3x2 grid) — bottom-left
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const slotX = INVENTORY_X + col * (INVENTORY_SLOT_W + 2);
    const slotY = INVENTORY_Y + 11 + row * (INVENTORY_SLOT_H + 2);
    if (x >= slotX && x <= slotX + INVENTORY_SLOT_W &&
        y >= slotY && y <= slotY + INVENTORY_SLOT_H) {
      if (inventory[i]) {
        return { action: 'useItem', data: { slot: i, item: inventory[i] } };
      }
      return null;
    }
  }

  return null;
}

/**
 * Scroll the upgrade panel.
 */
export function scrollUpgrades(direction) {
  upgradeScrollOffset += direction * UPGRADE_ROW_H;
  if (upgradeScrollOffset < 0) upgradeScrollOffset = 0;
}

/**
 * Check if coordinates are within the upgrade panel area.
 */
export function isUpgradePanelArea(x, y) {
  return x >= UPGRADE_PANEL_X && x <= UPGRADE_PANEL_X + UPGRADE_PANEL_W &&
         y >= UPGRADE_PANEL_Y && y <= UPGRADE_PANEL_Y + UPGRADE_PANEL_H;
}

/**
 * Check if coordinates are in the prestige shop area.
 */
export function isPrestigeShopArea(x, y) {
  if (!prestigeShopOpen) return false;
  return x >= PRESTIGE_SHOP_X && x <= PRESTIGE_SHOP_X + PRESTIGE_SHOP_W &&
         y >= PRESTIGE_SHOP_Y && y <= PRESTIGE_SHOP_Y + PRESTIGE_SHOP_H;
}
