import { CONFIG } from '../config.js';

/**
 * Get the player's maximum sanity, including Iron Will bonuses.
 * @param {object} state
 * @returns {number}
 */
export function getMaxSanity(state) {
  let max = 100;

  const ironWillLevel = state.upgradeLevels.ironWill || 0;
  const ironWillCfg = CONFIG.UPGRADES.find(u => u.id === 'ironWill');
  if (ironWillCfg) {
    max += ironWillLevel * ironWillCfg.effect.value;
  }

  // Echo Memory prestige bonus
  const echoMemoryLevel = state.prestigeUpgradeLevels.echoMemory || 0;
  if (echoMemoryLevel > 0) {
    const echoMemoryCfg = CONFIG.PRESTIGE_UPGRADES.find(u => u.id === 'echoMemory');
    if (echoMemoryCfg) {
      max += echoMemoryLevel * echoMemoryCfg.effect.value;
    }
  }

  return max;
}

/**
 * Get the current sanity decay rate per second.
 * @param {object} state
 * @returns {number}
 */
export function getSanityDecayRate(state) {
  // Check halt-decay buff
  if (state.activeBuffs && state.activeBuffs.some(b => b.type === 'haltDecay')) {
    return 0;
  }

  const zone = CONFIG.ZONES[state.currentZone] || CONFIG.ZONES[0];
  let rate = zone.sanityDecay;

  // Dim Lantern reduction
  const dimLanternLevel = state.upgradeLevels.dimLantern || 0;
  const dimLanternCfg = CONFIG.UPGRADES.find(u => u.id === 'dimLantern');
  if (dimLanternCfg && dimLanternLevel > 0) {
    const reduction = dimLanternLevel * dimLanternCfg.effect.value;
    rate *= (1 - Math.min(reduction, 0.9)); // cap at 90% reduction
  }

  // Dark Pact: +25% sanity decay per level
  const darkPactLevel = state.upgradeLevels.darkPact || 0;
  if (darkPactLevel > 0) {
    rate *= 1 + darkPactLevel * 0.25;
  }

  return rate;
}

/**
 * Get the minimum sanity floor the player can reach.
 * @param {object} state
 * @returns {number}
 */
export function getSanityFloor(state) {
  let floor = 0;

  // Void Walker upgrade
  const voidWalkerLevel = state.upgradeLevels.voidWalker || 0;
  const voidWalkerCfg = CONFIG.UPGRADES.find(u => u.id === 'voidWalker');
  if (voidWalkerCfg) {
    floor += voidWalkerLevel * voidWalkerCfg.effect.value;
  }

  // Prestige: Inner Peace sanity floor
  const innerPeaceLevel = state.prestigeUpgradeLevels.innerPeace || 0;
  const innerPeaceCfg = CONFIG.PRESTIGE_UPGRADES.find(u => u.id === 'innerPeace');
  if (innerPeaceCfg) {
    floor += innerPeaceLevel * innerPeaceCfg.effect.value;
  }

  return floor;
}

/**
 * Update sanity over time: decay, regen, floor clamping, second wind, speed penalty.
 * @param {object} state
 * @param {number} dt - Delta time in seconds
 */
export function update(state, dt) {
  if (isImmune(state)) {
    return;
  }

  const maxSanity = getMaxSanity(state);
  const floor = getSanityFloor(state);
  const decayRate = getSanityDecayRate(state);

  // Apply decay
  state.sanity -= decayRate * dt;

  // Apply regen from Focused Mind (value is per second)
  const focusedMindLevel = state.upgradeLevels.focusedMind || 0;
  const focusedMindCfg = CONFIG.UPGRADES.find(u => u.id === 'focusedMind');
  if (focusedMindCfg && focusedMindLevel > 0) {
    const regenPerSec = focusedMindLevel * focusedMindCfg.effect.value;
    state.sanity += regenPerSec * dt;
  }

  // Clamp to floor and max
  state.sanity = Math.max(state.sanity, floor);
  state.sanity = Math.min(state.sanity, maxSanity);

  // Second Wind: auto-restore to 30 sanity once per zone when hitting floor
  const secondWindLevel = state.upgradeLevels.secondWind || 0;
  if (secondWindLevel > 0 && !state.secondWindUsed && state.sanity <= floor + 1) {
    state.sanity = Math.max(state.sanity, 30);
    state.secondWindUsed = true;
  }

  // Track low sanity time for achievements
  if (state.sanity < 10) {
    if (state.stats) {
      state.stats.lowSanityTime = (state.stats.lowSanityTime || 0) + dt;
    }
  }

  // Check collapse
  if (state.sanity <= 0) {
    onCollapse(state);
  }
}

/**
 * Get the speed multiplier based on current sanity.
 * 1.0 above 50, linearly interpolates down to 0.5 at 0.
 * @param {number} sanity
 * @returns {number}
 */
export function getSpeedMultiplier(sanity) {
  if (sanity >= 50) return 1.0;
  if (sanity <= 0) return 0.5;
  // Lerp from 0.5 (at sanity 0) to 1.0 (at sanity 50)
  return 0.5 + (sanity / 50) * 0.5;
}

/**
 * Return the current sanity threshold name.
 * @param {number} sanity
 * @returns {string}
 */
export function getSanityThreshold(sanity) {
  if (sanity >= 75) return 'normal';
  if (sanity >= 50) return 'whispers';
  if (sanity >= 30) return 'shadows';
  if (sanity >= 15) return 'watching';
  if (sanity >= 5) return 'glitching';
  return 'collapse';
}

/**
 * Handle sanity collapse: lose 10% distance, reset sanity to 30.
 * @param {object} state
 */
export function onCollapse(state) {
  state.distance *= 0.9;
  state.sanity = 30;
}

/**
 * Check whether the player has an active sanity immunity buff.
 * @param {object} state
 * @returns {boolean}
 */
export function isImmune(state) {
  return !!(state.activeBuffs && state.activeBuffs.some(b => b.type === 'sanityImmunity'));
}
