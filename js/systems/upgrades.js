import { CONFIG } from '../config.js';

/**
 * Calculate the cost of the next level of an upgrade.
 * @param {object} upgradeConfig - The upgrade definition from CONFIG.UPGRADES
 * @param {number} currentLevel
 * @returns {number}
 */
export function getUpgradeCost(upgradeConfig, currentLevel) {
  return Math.floor(upgradeConfig.baseCost * Math.pow(upgradeConfig.costScale, currentLevel));
}

/**
 * Check whether the player can afford a given upgrade.
 * @param {object} state
 * @param {string} upgradeId
 * @returns {boolean}
 */
export function canAfford(state, upgradeId) {
  const cfg = CONFIG.UPGRADES.find(u => u.id === upgradeId);
  if (!cfg) return false;

  const level = getUpgradeLevel(state, upgradeId);
  if (level >= cfg.maxLevel) return false;

  const cost = getUpgradeCost(cfg, level);
  return state.steps >= cost;
}

/**
 * Purchase an upgrade: deduct steps, increment level.
 * @param {object} state
 * @param {string} upgradeId
 * @returns {boolean} Whether the purchase succeeded
 */
export function purchase(state, upgradeId) {
  const cfg = CONFIG.UPGRADES.find(u => u.id === upgradeId);
  if (!cfg) return false;

  const level = getUpgradeLevel(state, upgradeId);
  if (level >= cfg.maxLevel) return false;

  const cost = getUpgradeCost(cfg, level);
  if (state.steps < cost) return false;

  state.steps -= cost;
  state.upgradeLevels[upgradeId] = level + 1;

  // Track maxed upgrades for achievements
  if (state.upgradeLevels[upgradeId] >= cfg.maxLevel) {
    let maxedCount = 0;
    for (const u of CONFIG.UPGRADES) {
      if ((state.upgradeLevels[u.id] || 0) >= u.maxLevel) {
        maxedCount++;
      }
    }
    state.stats.maxedUpgrades = maxedCount;
  }

  return true;
}

/**
 * Get the current level of an upgrade.
 * @param {object} state
 * @param {string} upgradeId
 * @returns {number}
 */
export function getUpgradeLevel(state, upgradeId) {
  return state.upgradeLevels[upgradeId] || 0;
}

/**
 * Get the computed effect value of an upgrade at its current level,
 * including prestige upgradeEfficiency bonus.
 * @param {object} state
 * @param {string} upgradeId
 * @returns {number}
 */
export function getEffectValue(state, upgradeId) {
  const cfg = CONFIG.UPGRADES.find(u => u.id === upgradeId);
  if (!cfg) return 0;

  const level = getUpgradeLevel(state, upgradeId);
  let value = level * cfg.effect.value;

  // Prestige: Dark Resonance upgrade efficiency bonus
  const darkResonanceLevel = state.prestigeUpgradeLevels.darkResonance || 0;
  const darkResonanceCfg = CONFIG.PRESTIGE_UPGRADES.find(u => u.id === 'darkResonance');
  if (darkResonanceCfg && darkResonanceLevel > 0) {
    value *= 1 + darkResonanceLevel * darkResonanceCfg.effect.value;
  }

  return value;
}

/**
 * Check whether an upgrade is at its maximum level.
 * @param {object} state
 * @param {string} upgradeId
 * @returns {boolean}
 */
export function isMaxed(state, upgradeId) {
  const cfg = CONFIG.UPGRADES.find(u => u.id === upgradeId);
  if (!cfg) return true;
  return getUpgradeLevel(state, upgradeId) >= cfg.maxLevel;
}

/**
 * Get all upgrades the player can currently see, based on zone and distance
 * progression thresholds. Upgrades are revealed gradually as the player advances.
 * @param {object} state
 * @returns {object[]} Array of upgrade config objects with current level and cost info
 */
export function getAvailableUpgrades(state) {
  // Define visibility thresholds: upgrades unlock as the player progresses
  const visibilityRules = {
    sturdyBoots:    { minZone: 0, minDist: 0 },
    longerStride:   { minZone: 0, minDist: 100 },
    dimLantern:     { minZone: 0, minDist: 200 },
    doubleStep:     { minZone: 1, minDist: 300 },
    momentum:       { minZone: 1, minDist: 500 },
    autoShuffle:    { minZone: 1, minDist: 500 },
    secondWind:     { minZone: 2, minDist: 1500 },
    nightVision:    { minZone: 2, minDist: 1500 },
    ironWill:       { minZone: 2, minDist: 1500 },
    thickSoles:     { minZone: 3, minDist: 3500 },
    echoStep:       { minZone: 3, minDist: 3500 },
    shadowCloak:    { minZone: 3, minDist: 3500 },
    focusedMind:    { minZone: 4, minDist: 7000 },
    adrenalineRush: { minZone: 4, minDist: 7000 },
    swiftFeet:      { minZone: 5, minDist: 12000 },
    voidWalker:     { minZone: 5, minDist: 12000 },
    darkPact:       { minZone: 6, minDist: 20000 },
    finalPush:      { minZone: 6, minDist: 20000 }
  };

  const available = [];

  for (const cfg of CONFIG.UPGRADES) {
    const rule = visibilityRules[cfg.id];

    // If no rule defined, show by default
    if (rule) {
      if (state.currentZone < rule.minZone && state.totalDistance < rule.minDist) {
        continue;
      }
    }

    const level = getUpgradeLevel(state, cfg.id);
    const cost = level < cfg.maxLevel ? getUpgradeCost(cfg, level) : null;

    available.push({
      ...cfg,
      currentLevel: level,
      currentCost: cost,
      maxed: level >= cfg.maxLevel,
      affordable: cost !== null && state.steps >= cost
    });
  }

  return available;
}
