import { CONFIG } from '../config.js';

/**
 * Horror events: brief atmospheric text + visual effects lasting 2-5 seconds.
 */
const HORROR_EVENTS = [
  { text: 'Something is following you...', minZone: 0, duration: 3, effect: 'whisper' },
  { text: 'The walls are breathing', minZone: 1, duration: 3, effect: 'shake' },
  { text: "Don't look back", minZone: 1, duration: 2.5, effect: 'shadow' },
  { text: 'It knows your name', minZone: 2, duration: 3, effect: 'glitch' },
  { text: 'Your save file is corrupted', minZone: 2, duration: 2, effect: 'fakeError' },
  { text: 'You hear your own footsteps... behind you', minZone: 1, duration: 4, effect: 'whisper' },
  { text: 'The path behind you is gone', minZone: 0, duration: 3, effect: 'flicker' },
  { text: 'The darkness has weight', minZone: 3, duration: 3.5, effect: 'shadow' },
  { text: 'Your reflection kept walking', minZone: 4, duration: 2, effect: 'glitch' },
  { text: 'Why are you still playing?', minZone: 3, duration: 2, effect: 'fakeError' },
  { text: 'Something wet drips onto your neck', minZone: 2, duration: 3, effect: 'shake' },
  { text: 'The ground underneath is breathing', minZone: 3, duration: 2.5, effect: 'flicker' },
  { text: 'You forgot why you came here', minZone: 4, duration: 4, effect: 'screenTear' },
  { text: 'The shadows remember every step', minZone: 5, duration: 3, effect: 'invertColors' },
  { text: 'I can see your screen', minZone: 6, duration: 2, effect: 'fakeClose' },
  { text: 'It was always behind the screen', minZone: 5, duration: 5, effect: 'screenTear' },
  { text: 'Every click feeds it', minZone: 4, duration: 3, effect: 'glitch' },
  { text: 'The game does not want you to leave', minZone: 6, duration: 4, effect: 'fakeError' },
  { text: 'Your cursor is being watched', minZone: 3, duration: 3, effect: 'whisper' },
  { text: 'Something is standing behind you', minZone: 5, duration: 3, effect: 'shake' },
];

/** @type {{ event: object, remaining: number } | null} */
let activeEvent = null;

/**
 * Roll for a horror event based on zone horror level, sanity, and buffs.
 * @param {object} state
 * @param {number} dt - Delta time in seconds
 * @returns {object|null} The triggered event, or null
 */
export function rollEvent(state, dt) {
  // Don't trigger if one is already active
  if (activeEvent) return null;

  const zone = CONFIG.ZONES[state.currentZone];
  if (!zone) return null;

  // Base chance per second from zone horror level
  let chancePerSec = zone.horrorLevel * 0.05;

  // Increase frequency at low sanity
  if (state.sanity < 50) {
    const sanityFactor = 1 + (1 - state.sanity / 50) * 1.5;
    chancePerSec *= sanityFactor;
  }

  // Flickering Torch buff (reduceEvents) halves frequency
  if (state.activeBuffs && state.activeBuffs.some(b => b.type === 'reduceEvents')) {
    chancePerSec *= 0.5;
  }

  // Night Vision horrorReduction reduces event frequency
  const nightVisionLevel = state.upgradeLevels ? (state.upgradeLevels.nightVision || 0) : 0;
  if (nightVisionLevel > 0) {
    const nightVisionCfg = CONFIG.UPGRADES.find(u => u.id === 'nightVision');
    if (nightVisionCfg) {
      chancePerSec *= (1 - Math.min(nightVisionLevel * nightVisionCfg.effect.value, 0.9));
    }
  }

  // Convert per-second chance to per-frame probability
  const prob = 1 - Math.pow(1 - chancePerSec, dt);

  if (Math.random() >= prob) return null;

  // Filter events valid for the current zone
  const eligible = HORROR_EVENTS.filter(e => state.currentZone >= e.minZone);
  if (eligible.length === 0) return null;

  const event = eligible[Math.floor(Math.random() * eligible.length)];

  activeEvent = {
    event,
    remaining: event.duration
  };

  return event;
}

/**
 * Tick down the active event's remaining time.
 * @param {number} dt - Delta time in seconds
 */
export function update(dt) {
  if (!activeEvent) return;

  activeEvent.remaining -= dt;
  if (activeEvent.remaining <= 0) {
    activeEvent = null;
  }
}

/**
 * Get the currently active event, if any.
 * @returns {{ text: string, effect: string, remaining: number } | null}
 */
export function getActiveEvent() {
  if (!activeEvent) return null;

  return {
    text: activeEvent.event.text,
    effect: activeEvent.event.effect,
    remaining: activeEvent.remaining
  };
}
