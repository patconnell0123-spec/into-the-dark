import { CONFIG } from '../config.js';
import { hasBuff } from './items.js';

/**
 * Calculate steps gained per click, including upgrade and prestige bonuses.
 * @param {object} state
 * @returns {number}
 */
export function getStepsPerClick(state) {
  let base = 1;

  // Sturdy Boots: +1 per level
  const sturdyBootsLevel = state.upgradeLevels.sturdyBoots || 0;
  const sturdyBootsCfg = CONFIG.UPGRADES.find(u => u.id === 'sturdyBoots');
  if (sturdyBootsCfg) {
    base += sturdyBootsLevel * sturdyBootsCfg.effect.value;
  }

  // Thick Soles: +2 per level
  const thickSolesLevel = state.upgradeLevels.thickSoles || 0;
  const thickSolesCfg = CONFIG.UPGRADES.find(u => u.id === 'thickSoles');
  if (thickSolesCfg) {
    base += thickSolesLevel * thickSolesCfg.effect.value;
  }

  // Prestige: Phantom Steps global step bonus
  const phantomStepsLevel = state.prestigeUpgradeLevels.phantomSteps || 0;
  const phantomStepsCfg = CONFIG.PRESTIGE_UPGRADES.find(u => u.id === 'phantomSteps');
  if (phantomStepsCfg && phantomStepsLevel > 0) {
    base *= 1 + phantomStepsLevel * phantomStepsCfg.effect.value;
  }

  // Dark Pact: +50% steps per level
  const darkPactLevel = state.upgradeLevels.darkPact || 0;
  if (darkPactLevel > 0) {
    base *= 1 + darkPactLevel * 0.5;
  }

  // Void Lantern upgradeBoost buff: 3x output
  if (hasBuff(state, 'upgradeBoost')) {
    base *= 3;
  }

  return Math.floor(base);
}

/**
 * Calculate the distance multiplier applied to each step.
 * @param {object} state
 * @returns {number}
 */
export function getDistanceMultiplier(state) {
  let multi = 1;

  // Longer Stride
  const longerStrideLevel = state.upgradeLevels.longerStride || 0;
  const longerStrideCfg = CONFIG.UPGRADES.find(u => u.id === 'longerStride');
  if (longerStrideCfg) {
    multi += longerStrideLevel * longerStrideCfg.effect.value;
  }

  // Swift Feet
  const swiftFeetLevel = state.upgradeLevels.swiftFeet || 0;
  const swiftFeetCfg = CONFIG.UPGRADES.find(u => u.id === 'swiftFeet');
  if (swiftFeetCfg) {
    multi += swiftFeetLevel * swiftFeetCfg.effect.value;
  }

  // Final zone bonus (finalPush upgrade active in the last zone)
  const lastZone = CONFIG.ZONES[CONFIG.ZONES.length - 1];
  const finalPushLevel = state.upgradeLevels.finalPush || 0;
  const finalPushCfg = CONFIG.UPGRADES.find(u => u.id === 'finalPush');
  if (finalPushCfg && finalPushLevel > 0 && state.currentZone === lastZone.id) {
    multi += finalPushLevel * finalPushCfg.effect.value;
  }

  // Void Lantern upgradeBoost buff: 3x distance
  if (hasBuff(state, 'upgradeBoost')) {
    multi *= 3;
  }

  return multi;
}

/**
 * Calculate automatic steps per second from upgrades.
 * @param {object} state
 * @returns {number}
 */
export function getAutoStepsPerSecond(state) {
  let autoSteps = 0;

  const autoShuffleLevel = state.upgradeLevels.autoShuffle || 0;
  const autoShuffleCfg = CONFIG.UPGRADES.find(u => u.id === 'autoShuffle');
  if (autoShuffleCfg) {
    autoSteps += autoShuffleLevel * autoShuffleCfg.effect.value;
  }

  const echoStepLevel = state.upgradeLevels.echoStep || 0;
  const echoStepCfg = CONFIG.UPGRADES.find(u => u.id === 'echoStep');
  if (echoStepCfg) {
    autoSteps += echoStepLevel * echoStepCfg.effect.value;
  }

  return autoSteps;
}

/**
 * Add steps to the player, updating distance, zone, and checking item drops.
 * @param {object} state
 * @param {number} count - Number of raw steps to add
 * @returns {{ stepsAdded: number, distanceAdded: number }}
 */
export function addSteps(state, count) {
  const distanceMultiplier = getDistanceMultiplier(state);
  const distanceAdded = count * CONFIG.BASE_STEP_LENGTH * distanceMultiplier;

  state.steps += count;
  state.totalSteps += count;
  state.distance += distanceAdded;
  state.totalDistance += distanceAdded;

  // Zone update is handled by checkZoneTransition() in the main loop
  return { stepsAdded: count, distanceAdded };
}

/**
 * Determine which zone the player is in based on total distance.
 * @param {number} distance
 * @returns {number} Zone index
 */
export function getCurrentZone(distance) {
  for (let i = CONFIG.ZONES.length - 1; i >= 0; i--) {
    if (distance >= CONFIG.ZONES[i].startDist) {
      return i;
    }
  }
  return 0;
}

/**
 * Detect whether the player has transitioned to a new zone.
 * @param {object} state
 * @returns {{ changed: boolean, newZone: number, oldZone: number }}
 */
export function checkZoneTransition(state) {
  const oldZone = state.currentZone;
  const newZone = getCurrentZone(state.distance);

  if (newZone !== oldZone) {
    state.currentZone = newZone;
    state.secondWindUsed = false;
    return { changed: true, newZone, oldZone };
  }

  return { changed: false, newZone: oldZone, oldZone };
}

/**
 * Calculate prestige shards earned for a given total distance.
 * @param {number} totalDistance
 * @returns {number}
 */
export function getPrestigeShards(totalDistance) {
  return Math.floor(Math.sqrt(totalDistance / 1000));
}

/**
 * Check whether the player is eligible to prestige.
 * @param {object} state
 * @returns {boolean}
 */
export function canPrestige(state) {
  return state.distance >= CONFIG.PRESTIGE_THRESHOLD;
}
