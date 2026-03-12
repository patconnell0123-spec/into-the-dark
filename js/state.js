import { CONFIG } from './config.js';

export function createInitialState() {
  const upgradeLevels = {};
  for (const upgrade of CONFIG.UPGRADES) {
    upgradeLevels[upgrade.id] = 0;
  }

  const prestigeUpgradeLevels = {};
  for (const upgrade of CONFIG.PRESTIGE_UPGRADES) {
    prestigeUpgradeLevels[upgrade.id] = 0;
  }

  return {
    steps: 0,
    totalSteps: 0,
    distance: 0,
    totalDistance: 0,
    sanity: 100,
    maxSanity: 100,
    currentZone: 0,
    upgradeLevels,
    prestigeUpgradeLevels,
    echoShards: 0,
    totalEchoShards: 0,
    prestigeCount: 0,
    inventory: [],
    activeBuffs: [],
    achievements: [],
    stats: {
      totalSteps: 0,
      totalDistance: 0,
      totalClicks: 0,
      maxClickRate: 0,
      lowSanityTime: 0,
      stealthCompleted: 0,
      bridgeCompleted: 0,
      hordeCompleted: 0,
      doppelgangerCompleted: 0,
      itemsUsed: 0,
      maxedUpgrades: 0,
      timePlayed: 0
    },
    secondWindUsed: false,
    encounter: null,
    autoStepsAccumulator: 0,
    clickTimestamps: [],
    gameTime: 0
  };
}

function serializeState(state) {
  return {
    steps: state.steps,
    totalSteps: state.totalSteps,
    distance: state.distance,
    totalDistance: state.totalDistance,
    sanity: state.sanity,
    maxSanity: state.maxSanity,
    currentZone: state.currentZone,
    upgradeLevels: { ...state.upgradeLevels },
    prestigeUpgradeLevels: { ...state.prestigeUpgradeLevels },
    echoShards: state.echoShards,
    totalEchoShards: state.totalEchoShards,
    prestigeCount: state.prestigeCount,
    inventory: state.inventory.map(item => ({ ...item })),
    activeBuffs: state.activeBuffs.map(buff => ({ ...buff })),
    achievements: [...state.achievements],
    stats: { ...state.stats },
    secondWindUsed: state.secondWindUsed,
    autoStepsAccumulator: state.autoStepsAccumulator,
    gameTime: state.gameTime
  };
}

export function saveState(state) {
  try {
    const data = serializeState(state);
    const json = JSON.stringify(data);
    localStorage.setItem('intotheDark_save', json);
    return true;
  } catch (e) {
    console.error('Failed to save game state:', e);
    return false;
  }
}

export function loadState() {
  try {
    const json = localStorage.getItem('intotheDark_save');
    if (!json) return null;

    const saved = JSON.parse(json);
    const defaults = createInitialState();

    // Merge saved data with defaults for forward compatibility
    const state = { ...defaults };

    // Scalar fields
    const scalarKeys = [
      'steps', 'totalSteps', 'distance', 'totalDistance',
      'sanity', 'maxSanity', 'currentZone',
      'echoShards', 'totalEchoShards', 'prestigeCount',
      'secondWindUsed', 'autoStepsAccumulator', 'gameTime'
    ];
    for (const key of scalarKeys) {
      if (saved[key] !== undefined) {
        state[key] = saved[key];
      }
    }

    // Merge upgrade levels (keep defaults for new upgrades)
    if (saved.upgradeLevels) {
      for (const id in saved.upgradeLevels) {
        if (id in state.upgradeLevels) {
          state.upgradeLevels[id] = saved.upgradeLevels[id];
        }
      }
    }

    // Merge prestige upgrade levels
    if (saved.prestigeUpgradeLevels) {
      for (const id in saved.prestigeUpgradeLevels) {
        if (id in state.prestigeUpgradeLevels) {
          state.prestigeUpgradeLevels[id] = saved.prestigeUpgradeLevels[id];
        }
      }
    }

    // Arrays
    if (Array.isArray(saved.inventory)) {
      state.inventory = saved.inventory;
    }
    if (Array.isArray(saved.activeBuffs)) {
      state.activeBuffs = saved.activeBuffs;
    }
    if (Array.isArray(saved.achievements)) {
      state.achievements = saved.achievements;
    }

    // Merge stats with defaults for new stat fields
    if (saved.stats && typeof saved.stats === 'object') {
      state.stats = { ...defaults.stats, ...saved.stats };
    }

    // Transient fields reset on load
    state.encounter = null;
    state.clickTimestamps = [];

    return state;
  } catch (e) {
    console.error('Failed to load game state:', e);
    return null;
  }
}

export function resetForPrestige(state) {
  const defaults = createInitialState();

  // Calculate echo shards earned using the sqrt formula
  const shardsEarned = Math.floor(Math.sqrt(state.distance / 1000));

  // Preserve prestige-persistent fields
  const preserved = {
    prestigeUpgradeLevels: { ...state.prestigeUpgradeLevels },
    echoShards: state.echoShards + shardsEarned,
    totalEchoShards: state.totalEchoShards + shardsEarned,
    prestigeCount: state.prestigeCount + 1,
    achievements: [...state.achievements],
    stats: { ...state.stats }
  };

  // Accumulate lifetime stats before reset
  preserved.stats.totalSteps += state.totalSteps;
  preserved.stats.totalDistance += state.totalDistance;
  preserved.stats.timePlayed += state.gameTime;

  // Reset to fresh run state
  const newState = createInitialState();

  // Apply preserved fields
  newState.prestigeUpgradeLevels = preserved.prestigeUpgradeLevels;
  newState.echoShards = preserved.echoShards;
  newState.totalEchoShards = preserved.totalEchoShards;
  newState.prestigeCount = preserved.prestigeCount;
  newState.achievements = preserved.achievements;
  newState.stats = preserved.stats;

  // Apply prestige upgrade effects to starting state
  const echoMemoryLevel = newState.prestigeUpgradeLevels.echoMemory || 0;
  if (echoMemoryLevel > 0) {
    const bonusSanity = echoMemoryLevel * 10;
    newState.sanity = Math.min(newState.sanity + bonusSanity, newState.maxSanity + bonusSanity);
    newState.maxSanity += bonusSanity;
  }

  const zoneSkipLevel = newState.prestigeUpgradeLevels.zoneSkip || 0;
  if (zoneSkipLevel > 0) {
    newState.currentZone = Math.min(zoneSkipLevel, CONFIG.ZONES.length - 1);
    newState.distance = CONFIG.ZONES[newState.currentZone].startDist;
  }

  // Copy back into the original state object
  Object.assign(state, newState);

  return state;
}

export function exportSave(state) {
  try {
    const data = serializeState(state);
    const json = JSON.stringify(data);
    return btoa(unescape(encodeURIComponent(json)));
  } catch (e) {
    console.error('Failed to export save:', e);
    return null;
  }
}

export function importSave(str) {
  try {
    if (!str || typeof str !== 'string') {
      throw new Error('Invalid save string');
    }

    const json = decodeURIComponent(escape(atob(str)));
    const saved = JSON.parse(json);

    // Validate essential fields
    if (typeof saved !== 'object' || saved === null) {
      throw new Error('Decoded save is not an object');
    }
    if (typeof saved.steps !== 'number' || typeof saved.distance !== 'number') {
      throw new Error('Save data missing essential numeric fields');
    }
    if (typeof saved.sanity !== 'number' || saved.sanity < 0) {
      throw new Error('Save data has invalid sanity value');
    }
    if (typeof saved.currentZone !== 'number' || saved.currentZone < 0 || saved.currentZone >= CONFIG.ZONES.length) {
      throw new Error('Save data has invalid zone');
    }
    if (typeof saved.upgradeLevels !== 'object') {
      throw new Error('Save data missing upgrade levels');
    }

    // Use loadState-style merging by temporarily placing in localStorage
    const tempKey = 'intotheDark_save';
    const previousSave = localStorage.getItem(tempKey);

    localStorage.setItem(tempKey, JSON.stringify(saved));
    const state = loadState();

    // Restore previous save if load failed
    if (!state) {
      if (previousSave) {
        localStorage.setItem(tempKey, previousSave);
      } else {
        localStorage.removeItem(tempKey);
      }
      throw new Error('Failed to parse imported save data');
    }

    return state;
  } catch (e) {
    console.error('Failed to import save:', e);
    return null;
  }
}
