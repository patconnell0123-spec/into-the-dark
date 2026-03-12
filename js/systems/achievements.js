import { CONFIG } from '../config.js';

/**
 * Check all achievements against current state and stats.
 * Newly unlocked achievements are added to state.achievements.
 * @param {object} state
 * @returns {object[]} Array of newly unlocked achievement config objects
 */
export function check(state) {
  const newlyUnlocked = [];

  // Build a combined stats-like object that achievement checks can query.
  // Achievement check functions expect a flat object with state + stats fields.
  const checkData = {
    totalSteps: state.totalSteps,
    currentZone: state.currentZone,
    prestigeCount: state.prestigeCount,
    lowSanityTime: state.stats.lowSanityTime || 0,
    stealthCompleted: state.stats.stealthCompleted || 0,
    bridgeCompleted: state.stats.bridgeCompleted || 0,
    maxClickRate: state.stats.maxClickRate || 0,
    itemsUsed: state.stats.itemsUsed || 0,
    maxedUpgrades: state.stats.maxedUpgrades || 0
  };

  for (const achievement of CONFIG.ACHIEVEMENTS) {
    // Skip already unlocked
    if (state.achievements.includes(achievement.id)) {
      continue;
    }

    // Run the check function
    try {
      if (achievement.check(checkData)) {
        state.achievements.push(achievement.id);
        newlyUnlocked.push(achievement);
      }
    } catch (_e) {
      // Silently skip achievements with broken check functions
    }
  }

  return newlyUnlocked;
}

/**
 * Get the list of unlocked achievement config objects.
 * @param {object} state
 * @returns {object[]}
 */
export function getUnlocked(state) {
  return CONFIG.ACHIEVEMENTS.filter(a => state.achievements.includes(a.id));
}

/**
 * Get achievement progress counts.
 * @param {object} state
 * @returns {{ unlocked: number, total: number }}
 */
export function getProgress(state) {
  return {
    unlocked: state.achievements.length,
    total: CONFIG.ACHIEVEMENTS.length
  };
}
