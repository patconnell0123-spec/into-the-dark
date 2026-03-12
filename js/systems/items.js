import { CONFIG } from '../config.js';

const MAX_INVENTORY = 6;

/**
 * Roll for an item drop. If successful, add to inventory (max 6 items).
 * @param {object} state
 * @returns {object|null} The dropped item config, or null
 */
export function checkItemDrop(state) {
  if (state.inventory.length >= MAX_INVENTORY) {
    return null;
  }

  if (Math.random() >= CONFIG.ITEM_DROP_BASE_CHANCE) {
    return null;
  }

  // Weighted random selection by rarity
  const totalWeight = CONFIG.ITEMS.reduce((sum, item) => sum + item.rarity, 0);
  let roll = Math.random() * totalWeight;

  for (const itemCfg of CONFIG.ITEMS) {
    roll -= itemCfg.rarity;
    if (roll <= 0) {
      const item = {
        id: itemCfg.id,
        name: itemCfg.name,
        desc: itemCfg.desc,
        effect: { ...itemCfg.effect }
      };
      state.inventory.push(item);
      return item;
    }
  }

  return null;
}

/**
 * Use an item from inventory by index, applying its effect.
 * @param {object} state
 * @param {number} index - Inventory slot index
 * @returns {object|null} The used item, or null if invalid
 */
export function useItem(state, index) {
  if (index < 0 || index >= state.inventory.length) {
    return null;
  }

  const item = state.inventory[index];
  const effect = item.effect;

  switch (effect.type) {
    case 'restoreSanity':
      state.sanity = Math.min(state.sanity + effect.value, state.maxSanity);
      break;

    case 'haltDecay':
      state.activeBuffs.push({
        type: 'haltDecay',
        remaining: effect.duration,
        source: item.id
      });
      break;

    case 'reduceEvents':
      state.activeBuffs.push({
        type: 'reduceEvents',
        remaining: effect.duration,
        source: item.id
      });
      break;

    case 'doubleSteps':
      state.activeBuffs.push({
        type: 'doubleSteps',
        remaining: effect.duration,
        source: item.id
      });
      break;

    case 'skipEncounter':
      state.skipNextEncounter = true;
      break;

    case 'sanityImmunity':
      state.activeBuffs.push({
        type: 'sanityImmunity',
        remaining: effect.duration,
        source: item.id
      });
      break;

    case 'mirrorRestore':
      state.sanity = Math.min(state.sanity + effect.value, state.maxSanity);
      state.visualHallucination = true;
      state.hallucinationTimer = 5;
      break;

    case 'upgradeBoost':
      state.activeBuffs.push({
        type: 'upgradeBoost',
        remaining: effect.duration,
        source: item.id
      });
      break;

    default:
      return null;
  }

  // Remove item from inventory
  state.inventory.splice(index, 1);

  // Track stats
  state.stats.itemsUsed = (state.stats.itemsUsed || 0) + 1;

  return item;
}

/**
 * Tick down active buff durations and remove expired ones.
 * @param {object} state
 * @param {number} dt - Delta time in seconds
 */
export function updateBuffs(state, dt) {
  if (!state.activeBuffs || state.activeBuffs.length === 0) return;

  for (let i = state.activeBuffs.length - 1; i >= 0; i--) {
    state.activeBuffs[i].remaining -= dt;
    if (state.activeBuffs[i].remaining <= 0) {
      state.activeBuffs.splice(i, 1);
    }
  }
}

/**
 * Check whether a buff of a given type is currently active.
 * @param {object} state
 * @param {string} buffType
 * @returns {boolean}
 */
export function hasBuff(state, buffType) {
  return !!(state.activeBuffs && state.activeBuffs.some(b => b.type === buffType && b.remaining > 0));
}
