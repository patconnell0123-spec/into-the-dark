// main.js — Bootstrap, game loop, wire all systems and rendering together

import { CONFIG } from './config.js';
import { createInitialState, saveState, loadState, resetForPrestige } from './state.js';
import * as Input from './input.js';
import * as Audio from './utils/audio.js';

import { createGameLoop } from './engine/gameLoop.js';
import * as Renderer from './engine/renderer.js';
import * as Camera from './engine/camera.js';
import * as Particles from './engine/particles.js';

import * as Progression from './systems/progression.js';
import * as Sanity from './systems/sanity.js';
import * as Upgrades from './systems/upgrades.js';
import * as Items from './systems/items.js';
import * as Achievements from './systems/achievements.js';
import * as Encounters from './systems/encounters.js';
import * as Events from './systems/events.js';

import { renderBackground } from './rendering/background.js';
import { renderPlayer } from './rendering/player.js';
import { renderEntities } from './rendering/entities.js';
import { renderHUD, handleClick as hudHandleClick, scrollUpgrades, isUpgradePanelArea, isPrestigeShopArea } from './rendering/hud.js';
import { renderEffects } from './rendering/effects.js';
import { drawCenteredText, drawFadeText } from './rendering/text.js';

// --- Initialization ---
const canvas = document.getElementById('gameCanvas');
Renderer.init(canvas);

// Load or create state
let state = loadState() || createInitialState();

// Notification queue for achievements, items, zone transitions
let notifications = [];
let currentNotification = null;
let notificationTimer = 0;

// Track last click time in game-time for player animation
let lastClickGameTime = 0;
let audioInitialized = false;

// Save timer
let saveTimer = 0;

// Encounter result display timer
let encounterResultTimer = 0;
let encounterResult = null;

// Collapse notification
let collapseNotification = null;

// Zone transition overlay
let zoneTransitionOverlay = null;

/**
 * Convert client (screen) coordinates to internal 320x180 coordinates.
 */
function toInternalCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const displayW = canvas.width;
  const displayH = canvas.height;
  const scaleX = displayW / CONFIG.INTERNAL_WIDTH;
  const scaleY = displayH / CONFIG.INTERNAL_HEIGHT;
  const scale = Math.min(scaleX, scaleY);
  const destW = CONFIG.INTERNAL_WIDTH * scale;
  const destH = CONFIG.INTERNAL_HEIGHT * scale;
  const destX = (displayW - destW) / 2;
  const destY = (displayH - destH) / 2;

  const x = (clientX - rect.left - destX) / scale;
  const y = (clientY - rect.top - destY) / scale;
  return { x, y };
}

// Initialize input
Input.init(canvas, toInternalCoords);

// Handle clicks
Input.onClick((x, y) => {
  // Initialize audio on first click
  if (!audioInitialized) {
    Audio.init();
    Audio.playAmbient();
    audioInitialized = true;
  }

  // Check HUD interactions first
  const hudResult = hudHandleClick(x, y, buildHUDState());
  if (hudResult) {
    handleHUDAction(hudResult);
    Audio.playClick();
    return;
  }

  // If upgrade panel area was clicked but no button hit, still consume the click
  if (isUpgradePanelArea(x, y)) return;

  // If prestige shop area was clicked, consume the click
  if (isPrestigeShopArea(x, y)) return;

  // Inventory area check (bottom-left)
  if (x >= 4 && x <= 150 && y >= 139 && y <= 176) return;

  // Game click — take steps
  handleGameClick();
});

// Handle scroll for upgrade panel
Input.onScroll((direction) => {
  scrollUpgrades(direction);
});

/**
 * Handle a game area click (walking).
 */
function handleGameClick() {
  lastClickGameTime = state.gameTime;
  state.stats.totalClicks = (state.stats.totalClicks || 0) + 1;

  // Update max click rate
  const clickRate = Input.getClickRate();
  if (clickRate > (state.stats.maxClickRate || 0)) {
    state.stats.maxClickRate = clickRate;
  }

  // Handle encounter clicks
  if (Encounters.isActive(state)) {
    Encounters.onClick(state, Input.getLastClickX());
    Audio.playClick();
    return;
  }

  // Calculate steps
  let stepsPerClick = Progression.getStepsPerClick(state);

  // Double Step chance
  const doubleChance = Upgrades.getEffectValue(state, 'doubleStep');
  if (doubleChance > 0 && Math.random() < doubleChance) {
    stepsPerClick *= 2;
  }

  // Momentum bonus (5+ clicks/sec)
  const momentumLevel = Upgrades.getUpgradeLevel(state, 'momentum');
  if (momentumLevel > 0 && clickRate >= 5) {
    const momentumBonus = Upgrades.getEffectValue(state, 'momentum');
    stepsPerClick = Math.floor(stepsPerClick * (1 + momentumBonus));
  }

  // Adrenaline Shot buff (2x steps)
  if (Items.hasBuff(state, 'doubleSteps')) {
    stepsPerClick *= 2;
  }

  // Sanity speed penalty
  const speedMul = Sanity.getSpeedMultiplier(state.sanity);
  stepsPerClick = Math.max(1, Math.floor(stepsPerClick * speedMul));

  // Zone 8: clicking hurts sanity
  if (state.currentZone >= 7) {
    state.sanity -= 0.5;
    if (state.sanity < 0) state.sanity = 0;
  }

  const result = Progression.addSteps(state, stepsPerClick);

  // Check item drop
  const droppedItem = Items.checkItemDrop(state);
  if (droppedItem) {
    addNotification(`Found: ${droppedItem.name}`, '#8f8');
  }

  // Particles for walking
  Particles.emitDust(84, 158);

  // Audio
  Audio.playFootstep();
}

/**
 * Handle a HUD action (buy upgrade, use item, prestige).
 */
function handleHUDAction(result) {
  switch (result.action) {
    case 'buyUpgrade': {
      const success = Upgrades.purchase(state, result.data.id);
      if (success) {
        addNotification(`Upgraded: ${result.data.id}`, '#ff8');
      }
      break;
    }
    case 'useItem': {
      const item = Items.useItem(state, result.data.slot);
      if (item) {
        addNotification(`Used: ${item.name}`, '#8ff');
        if (item.effect.type === 'mirrorRestore') {
          Camera.shake(8);
          Particles.emitGlitch(160, 90);
        }
      }
      break;
    }
    case 'prestige': {
      if (Progression.canPrestige(state)) {
        const shards = Progression.getPrestigeShards(state.distance);
        resetForPrestige(state);
        addNotification(`Prestige! +${shards} Echo Shards`, '#d8f');
        Audio.playPrestige();
        Camera.shake(12);
        lastClickGameTime = 0;
      }
      break;
    }
    case 'buyPrestigeUpgrade': {
      const puId = result.data.id;
      const puCfg = CONFIG.PRESTIGE_UPGRADES.find(u => u.id === puId);
      if (puCfg) {
        const level = state.prestigeUpgradeLevels[puId] || 0;
        if (level < puCfg.maxLevel && state.echoShards >= puCfg.cost) {
          state.echoShards -= puCfg.cost;
          state.prestigeUpgradeLevels[puId] = level + 1;
          addNotification(`${puCfg.name} upgraded!`, '#caf');
        }
      }
      break;
    }
    case 'none':
      break;
  }
}

/**
 * Build the state object expected by the HUD renderer.
 */
function buildHUDState() {
  const zone = CONFIG.ZONES[state.currentZone] || CONFIG.ZONES[0];
  const zoneProgress = zone.endDist === Infinity
    ? 0
    : Math.min(1, (state.distance - zone.startDist) / (zone.endDist - zone.startDist));

  const availUpgrades = Upgrades.getAvailableUpgrades(state);
  const upgrades = availUpgrades.map(u => ({
    id: u.id,
    name: u.name,
    desc: u.desc,
    cost: u.currentCost,
    level: u.currentLevel,
    maxLevel: u.maxLevel,
    maxed: u.maxed,
  }));

  // Build encounter UI state
  let encounter = null;
  if (state.encounter && state.encounter.phase === 'active') {
    const cfg = CONFIG.ENCOUNTERS[state.encounter.type];

    // Calculate effective required clicks (with Adrenaline Rush)
    let effectiveClicksNeeded = cfg ? cfg.requiredClicks : 0;
    if (state.encounter.type === 'bridge') {
      const adrenalineLevel = state.upgradeLevels.adrenalineRush || 0;
      if (adrenalineLevel > 0) {
        const adrenalineCfg = CONFIG.UPGRADES.find(u => u.id === 'adrenalineRush');
        if (adrenalineCfg) {
          effectiveClicksNeeded = Math.max(3, Math.floor(effectiveClicksNeeded * (1 - adrenalineLevel * adrenalineCfg.effect.value)));
        }
      }
    }

    encounter = {
      active: true,
      type: state.encounter.type,
      name: cfg ? cfg.name : state.encounter.type,
      timer: state.encounter.timer,
      timerMax: cfg ? cfg.duration : 10,
      clicks: state.encounter.clicks,
      clicksNeeded: effectiveClicksNeeded,
      instructions: getEncounterInstructions(state.encounter.type),
      rate: state.encounter.type === 'stealth' ? Math.min(1, Input.getClickRate() / ((cfg && cfg.maxClickRate) || 2) * 0.5) : 0,
      safeStart: 0,
      safeEnd: state.encounter.type === 'stealth' ? 0.5 : 1,
      progress: state.encounter.type === 'horde' ? Math.min(1, Input.getClickRate() / ((cfg && cfg.requiredClickRate) || 4)) : null,
      pattern: state.encounter.pattern || null,
      patternIndex: state.encounter.patternIndex || 0,
      counter: state.encounter.counter || 0,
    };
  }

  // Build prestige upgrade list for shop
  const prestigeUpgrades = CONFIG.PRESTIGE_UPGRADES.map(pu => ({
    id: pu.id,
    name: pu.name,
    desc: pu.desc,
    cost: pu.cost,
    level: state.prestigeUpgradeLevels[pu.id] || 0,
    maxLevel: pu.maxLevel,
  }));

  // Collapse notification update
  if (collapseNotification) {
    collapseNotification.elapsed += 0; // elapsed is updated in update()
  }

  return {
    sanity: state.sanity,
    maxSanity: Sanity.getMaxSanity(state),
    steps: state.steps,
    distance: state.distance,
    zone: state.currentZone,
    zoneName: zone.name,
    zoneProgress,
    upgrades,
    inventory: state.inventory,
    encounter,
    achievement: currentNotification,
    prestigeAvailable: Progression.canPrestige(state),
    activeBuffs: state.activeBuffs || [],
    echoShards: state.echoShards || 0,
    stepsPerSec: Progression.getAutoStepsPerSecond(state) * Math.max(1, Math.floor(Progression.getStepsPerClick(state) * 0.5)),
    clickRate: Input.getClickRate(),
    collapseNotification,
    prestigeUpgrades,
    prestigeShardPreview: Progression.getPrestigeShards(state.distance),
  };
}

function getEncounterInstructions(type) {
  switch (type) {
    case 'stealth': return 'Click SLOWLY or be detected!';
    case 'bridge': return 'Click FAST to cross!';
    case 'doppelganger': return 'Click to match the pattern!';
    case 'horde': return 'Click RAPIDLY to outrun them!';
    case 'reversed': return 'DO NOT CLICK!';
    default: return '';
  }
}

/**
 * Add a notification to the queue.
 */
function addNotification(text, color = '#fc8') {
  notifications.push({ text, color, elapsed: 0, duration: 3 });
}

// --- Game Loop ---

let prevZone = state.currentZone;

function update(dt) {
  state.gameTime += dt;
  state.maxSanity = Sanity.getMaxSanity(state);

  // Auto-steps use a fraction of click power
  const autoSteps = Progression.getAutoStepsPerSecond(state);
  if (autoSteps > 0) {
    state.autoStepsAccumulator += autoSteps * dt;
    while (state.autoStepsAccumulator >= 1) {
      state.autoStepsAccumulator -= 1;
      let steps = Math.max(1, Math.floor(Progression.getStepsPerClick(state) * 0.5));
      if (Items.hasBuff(state, 'doubleSteps')) steps *= 2;
      Progression.addSteps(state, steps);
    }
  }

  // Track pre-collapse distance for notification
  const preCollapseDist = state.distance;
  const preSanity = state.sanity;

  // Sanity update
  Sanity.update(state, dt);

  // Detect collapse (sanity was > 0, now reset to 30 with distance loss)
  if (preSanity > 0 && state.sanity === 30 && state.distance < preCollapseDist) {
    const distLost = preCollapseDist - state.distance;
    collapseNotification = { distanceLost: distLost, elapsed: 0, duration: 2.5 };
    Camera.shake(15);
    Audio.playCollapseStinger();
  }

  // Dynamic ambient audio
  if (audioInitialized) {
    const sanityPctForAudio = (state.sanity / state.maxSanity) * 100;
    Audio.updateAmbient(state.currentZone, sanityPctForAudio);
  }

  // Camera shake at low sanity
  const sanityPct = (state.sanity / state.maxSanity) * 100;
  if (sanityPct < 30) {
    const shakeIntensity = (30 - sanityPct) / 30 * 2;
    if (Math.random() < 0.05) {
      Camera.shake(shakeIntensity);
    }
  }

  // Buff timers
  Items.updateBuffs(state, dt);

  // Clear visual hallucination after 5 seconds
  if (state.visualHallucination) {
    state.hallucinationTimer = (state.hallucinationTimer || 5) - dt;
    if (state.hallucinationTimer <= 0) {
      state.visualHallucination = false;
      state.hallucinationTimer = 0;
    }
  }

  // Encounter update
  if (Encounters.isActive(state)) {
    Encounters.update(state, dt);

    // Check if encounter just ended
    if (state.encounter && state.encounter.phase === 'resolved' && encounterResult === null) {
      encounterResult = state.encounter.success;
      encounterResultTimer = 2;
      if (encounterResult) {
        Audio.playEncounterSuccess();
        addNotification('Encounter survived!', '#8f8');
      } else {
        Audio.playEncounterFail();
        Camera.shake(10);
        addNotification('Encounter failed!', '#f88');
        Particles.emitSanityLoss(80, 148);
      }
    }
  }

  // Clear resolved encounter after display time
  if (encounterResult !== null) {
    encounterResultTimer -= dt;
    if (encounterResultTimer <= 0) {
      state.encounter = null;
      encounterResult = null;
    }
  }

  // Roll for encounters (only when not in one)
  if (!state.encounter) {
    const encounterType = Encounters.rollEncounter(state, dt);
    if (encounterType) {
      Encounters.startEncounter(state, encounterType);
      Audio.playEncounterStart();
      addNotification(CONFIG.ENCOUNTERS[encounterType].name + '!', '#f84');
    }
  }

  // Horror events
  const event = Events.rollEvent(state, dt);
  if (event) {
    if (event.effect === 'shake') Camera.shake(6);
    if (event.effect === 'whisper') Audio.playSanityWhisper();
    Particles.emitGlitch(Math.random() * 320, Math.random() * 180);
  }
  Events.update(dt);

  // Zone transition check
  const zoneCheck = Progression.checkZoneTransition(state);
  if (zoneCheck.changed) {
    const zoneName = CONFIG.ZONES[zoneCheck.newZone].name;
    addNotification(`Entered: ${zoneName}`, '#fff');
    Camera.shake(4);
    Audio.playStinger();
    prevZone = zoneCheck.newZone;
    // Zone name fade-in overlay
    zoneTransitionOverlay = { name: zoneName, elapsed: 0, duration: 3 };
  }

  // Achievements
  const newAchievements = Achievements.check(state);
  for (const ach of newAchievements) {
    addNotification(`Achievement: ${ach.name}`, '#fc8');
  }

  // Notification management
  if (currentNotification) {
    currentNotification.elapsed += dt;
    if (currentNotification.elapsed >= currentNotification.duration) {
      currentNotification = null;
    }
  }
  if (!currentNotification && notifications.length > 0) {
    currentNotification = notifications.shift();
  }

  // Collapse notification timer
  if (collapseNotification) {
    collapseNotification.elapsed += dt;
    if (collapseNotification.elapsed >= collapseNotification.duration) {
      collapseNotification = null;
    }
  }

  // Zone transition overlay timer
  if (zoneTransitionOverlay) {
    zoneTransitionOverlay.elapsed += dt;
    if (zoneTransitionOverlay.elapsed >= zoneTransitionOverlay.duration) {
      zoneTransitionOverlay = null;
    }
  }

  // Camera update
  Camera.update(dt);

  // Particles
  Particles.update(dt);

  // Auto-save
  saveTimer += dt;
  if (saveTimer >= CONFIG.SAVE_INTERVAL) {
    saveTimer = 0;
    saveState(state);
  }

  // timePlayed is accumulated at prestige from state.gameTime
}

function render(alpha) {
  const ctx = Renderer.getCtx();
  const zone = CONFIG.ZONES[state.currentZone] || CONFIG.ZONES[0];

  // Clear
  Renderer.clear(zone.color);

  // Camera transform
  const camOff = Camera.getOffset();
  ctx.save();
  ctx.translate(camOff.x, camOff.y);

  // Build render state with fields the renderers expect
  // Calculate horror reduction from Night Vision
  const nightVisionLevel = state.upgradeLevels.nightVision || 0;
  const nightVisionCfg = CONFIG.UPGRADES.find(u => u.id === 'nightVision');
  const horrorReduction = nightVisionCfg ? nightVisionLevel * nightVisionCfg.effect.value : 0;

  const renderState = {
    sanity: state.sanity,
    maxSanity: Sanity.getMaxSanity(state),
    zone: state.currentZone,
    distance: state.distance,
    lastClickTime: lastClickGameTime,
    activeEvent: Events.getActiveEvent() ? Events.getActiveEvent().effect : null,
    horrorReduction,
  };

  // Background
  renderBackground(ctx, renderState, state.gameTime);

  // Entities
  renderEntities(ctx, renderState, state.gameTime);

  // Player
  renderPlayer(ctx, renderState, state.gameTime);

  // Particles
  Particles.render(ctx);

  ctx.restore();

  // HUD (no camera transform)
  const hudState = buildHUDState();
  renderHUD(ctx, hudState, state.gameTime);

  // Zone transition overlay
  if (zoneTransitionOverlay) {
    const zt = zoneTransitionOverlay;
    let ztAlpha;
    if (zt.elapsed < 0.5) {
      ztAlpha = zt.elapsed / 0.5;
    } else if (zt.elapsed < 2.0) {
      ztAlpha = 1;
    } else {
      ztAlpha = Math.max(0, 1 - (zt.elapsed - 2.0) / 1.0);
    }
    if (ztAlpha > 0) {
      drawFadeText(ctx, zt.name, 160 - zt.name.length * 3.5, 75, '#fff', 12, ztAlpha);
    }
  }

  // Event text overlay
  const activeEvent = Events.getActiveEvent();
  if (activeEvent) {
    const eventAlpha = Math.min(1, activeEvent.remaining / 0.5);
    drawFadeText(ctx, activeEvent.text, 160 - activeEvent.text.length * 2.5, 85, '#c44', 8, eventAlpha);
  }

  // Post-processing effects
  renderEffects(ctx, renderState, state.gameTime);

  // Present to screen
  Renderer.present();
}

// Create and start the loop
const loop = createGameLoop(update, render);
loop.start();

// Save on page unload
window.addEventListener('beforeunload', () => {
  saveState(state);
});
