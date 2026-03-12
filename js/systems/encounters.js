import { CONFIG } from '../config.js';

/**
 * Start an encounter of a given type.
 * @param {object} state
 * @param {string} type - Encounter type key (stealth, bridge, doppelganger, horde, reversed)
 */
export function startEncounter(state, type) {
  const cfg = CONFIG.ENCOUNTERS[type];
  if (!cfg) return;

  state.encounter = {
    type,
    timer: cfg.duration,
    clicks: 0,
    clickTimestamps: [],
    pattern: type === 'doppelganger' ? generatePattern(cfg.patterns) : null,
    patternIndex: 0,
    phase: 'active',
    success: null,
    // For reversed encounters: counter starts at a value that must not be reduced to 0
    counter: type === 'reversed' ? 10 : 0
  };
}

/**
 * Generate a doppelganger pattern: a sequence of L/R directions.
 * @param {number} length
 * @returns {string[]}
 */
function generatePattern(length) {
  const directions = ['L', 'R'];
  const pattern = [];
  for (let i = 0; i < length; i++) {
    pattern.push(directions[Math.floor(Math.random() * 2)]);
  }
  return pattern;
}

/**
 * Update an active encounter's timer. Check win/loss conditions.
 * @param {object} state
 * @param {number} dt - Delta time in seconds
 */
export function update(state, dt) {
  if (!state.encounter || state.encounter.phase !== 'active') return;

  const enc = state.encounter;
  enc.timer -= dt;

  if (enc.timer <= 0) {
    // Timer ran out — determine outcome based on type
    switch (enc.type) {
      case 'stealth':
        // Survived without clicking too fast — success
        endEncounter(state, true);
        break;

      case 'bridge': {
        // Adrenaline Rush reduces required clicks
        let required = CONFIG.ENCOUNTERS.bridge.requiredClicks;
        const adrenalineLevel = state.upgradeLevels.adrenalineRush || 0;
        if (adrenalineLevel > 0) {
          const adrenalineCfg = CONFIG.UPGRADES.find(u => u.id === 'adrenalineRush');
          if (adrenalineCfg) {
            required = Math.max(3, Math.floor(required * (1 - adrenalineLevel * adrenalineCfg.effect.value)));
          }
        }
        endEncounter(state, enc.clicks >= required);
        break;
      }

      case 'doppelganger':
        // Check if all patterns were matched
        endEncounter(state, enc.patternIndex >= enc.pattern.length);
        break;

      case 'horde':
        // Check sustained click rate
        endEncounter(state, getRecentClickRate(enc) >= CONFIG.ENCOUNTERS.horde.requiredClickRate);
        break;

      case 'reversed':
        // Survived without clicking too much — success if counter > 0
        endEncounter(state, enc.counter > 0);
        break;

      default:
        endEncounter(state, false);
    }
  }
}

/**
 * Register a click during an active encounter and check mechanics.
 * @param {object} state
 */
export function onClick(state, clickX) {
  if (!state.encounter || state.encounter.phase !== 'active') return;

  const enc = state.encounter;
  const now = performance.now();
  enc.clicks++;
  enc.clickTimestamps.push(now);

  // Keep only recent timestamps (last 3 seconds) for rate calculation
  const cutoff = now - 3000;
  enc.clickTimestamps = enc.clickTimestamps.filter(t => t >= cutoff);

  switch (enc.type) {
    case 'stealth': {
      // Fail if click rate exceeds maximum
      const rate = getRecentClickRate(enc);
      if (rate > CONFIG.ENCOUNTERS.stealth.maxClickRate) {
        endEncounter(state, false);
      }
      break;
    }

    case 'bridge': {
      // Adrenaline Rush reduces required clicks
      let required = CONFIG.ENCOUNTERS.bridge.requiredClicks;
      const adrenalineLevel = state.upgradeLevels.adrenalineRush || 0;
      if (adrenalineLevel > 0) {
        const adrenalineCfg = CONFIG.UPGRADES.find(u => u.id === 'adrenalineRush');
        if (adrenalineCfg) {
          required = Math.max(3, Math.floor(required * (1 - adrenalineLevel * adrenalineCfg.effect.value)));
        }
      }
      if (enc.clicks >= required) {
        endEncounter(state, true);
      }
      break;
    }

    case 'doppelganger': {
      // Match L/R pattern using left-half vs right-half screen clicks
      // Screen midpoint is 160 (internal 320px width)
      if (enc.patternIndex < enc.pattern.length) {
        const expected = enc.pattern[enc.patternIndex];
        const side = (clickX !== undefined && clickX < 160) ? 'L' : 'R';
        if (side === expected) {
          enc.patternIndex++;
          if (enc.patternIndex >= enc.pattern.length) {
            endEncounter(state, true);
          }
        } else {
          // Wrong side — fail immediately
          endEncounter(state, false);
        }
      }
      break;
    }

    case 'horde': {
      // Continuously check if click rate is maintained
      // Success is evaluated when timer expires
      break;
    }

    case 'reversed': {
      // Each click REDUCES the counter — player must NOT click
      enc.counter--;
      if (enc.counter <= 0) {
        endEncounter(state, false);
      }
      break;
    }
  }
}

/**
 * Calculate clicks per second from recent timestamps.
 * @param {object} encounter
 * @returns {number}
 */
function getRecentClickRate(encounter) {
  const timestamps = encounter.clickTimestamps;
  if (timestamps.length < 2) return timestamps.length;

  const span = (timestamps[timestamps.length - 1] - timestamps[0]) / 1000;
  if (span <= 0) return timestamps.length;

  return (timestamps.length - 1) / span;
}

/**
 * End the active encounter with a success or failure result.
 * @param {object} state
 * @param {boolean} success
 */
export function endEncounter(state, success) {
  if (!state.encounter) return;

  const enc = state.encounter;
  const cfg = CONFIG.ENCOUNTERS[enc.type];

  enc.phase = 'resolved';
  enc.success = success;

  if (success) {
    // Track encounter completion stats
    switch (enc.type) {
      case 'stealth':
        state.stats.stealthCompleted = (state.stats.stealthCompleted || 0) + 1;
        break;
      case 'bridge':
        state.stats.bridgeCompleted = (state.stats.bridgeCompleted || 0) + 1;
        break;
      case 'horde':
        state.stats.hordeCompleted = (state.stats.hordeCompleted || 0) + 1;
        break;
      case 'doppelganger':
        state.stats.doppelgangerCompleted = (state.stats.doppelgangerCompleted || 0) + 1;
        break;
    }
  } else if (cfg) {
    // Apply failure penalties
    state.sanity -= cfg.failSanityLoss || 0;
    state.distance = Math.max(0, state.distance - (cfg.failDistanceLoss || 0));

    if (state.sanity < 0) {
      state.sanity = 0;
    }
  }

  // Clear encounter after a brief delay (caller should check enc.phase)
  // The encounter object stays so the UI can show the result;
  // caller is responsible for clearing state.encounter = null when done.
}

/**
 * Get encounter types available in a given zone.
 * @param {number} zoneId
 * @returns {string[]}
 */
export function getEncounterForZone(zoneId) {
  const encountersByZone = [
    [],                                             // Zone 0: no encounters
    ['stealth'],                                    // Zone 1
    ['stealth', 'bridge'],                          // Zone 2
    ['stealth', 'bridge', 'doppelganger'],          // Zone 3
    ['bridge', 'doppelganger', 'horde'],            // Zone 4
    ['doppelganger', 'horde', 'reversed'],          // Zone 5
    ['stealth', 'bridge', 'horde', 'reversed'],     // Zone 6
    ['stealth', 'bridge', 'doppelganger', 'horde', 'reversed'] // Zone 7
  ];

  if (zoneId >= 0 && zoneId < encountersByZone.length) {
    return encountersByZone[zoneId];
  }
  return encountersByZone[encountersByZone.length - 1];
}

/**
 * Roll to see if a random encounter should trigger this frame.
 * @param {object} state
 * @returns {string|null} Encounter type to start, or null
 */
export function rollEncounter(state, dt) {
  // Don't roll if an encounter is already active
  if (state.encounter) return null;

  // Check skip encounter flag
  if (state.skipNextEncounter) {
    state.skipNextEncounter = false;
    return null;
  }

  const zone = CONFIG.ZONES[state.currentZone];
  if (!zone || zone.encounterChance <= 0) return null;

  let chancePerSec = zone.encounterChance;

  // Shadow Cloak reduces encounter chance
  const shadowCloakLevel = state.upgradeLevels.shadowCloak || 0;
  const shadowCloakCfg = CONFIG.UPGRADES.find(u => u.id === 'shadowCloak');
  if (shadowCloakCfg && shadowCloakLevel > 0) {
    const reduction = shadowCloakLevel * shadowCloakCfg.effect.value;
    chancePerSec *= (1 - Math.min(reduction, 0.9));
  }

  // Flickering Torch buff reduces encounter chance
  if (state.activeBuffs && state.activeBuffs.some(b => b.type === 'reduceEvents')) {
    chancePerSec *= 0.5;
  }

  // Convert per-second chance to per-frame probability (frame-rate independent)
  const prob = 1 - Math.pow(1 - chancePerSec, dt);

  if (Math.random() >= prob) return null;

  // Pick a random encounter type for this zone
  const types = getEncounterForZone(state.currentZone);
  if (types.length === 0) return null;

  return types[Math.floor(Math.random() * types.length)];
}

/**
 * Check if an encounter is currently in progress.
 * @param {object} state
 * @returns {boolean}
 */
export function isActive(state) {
  return !!(state.encounter && state.encounter.phase === 'active');
}
