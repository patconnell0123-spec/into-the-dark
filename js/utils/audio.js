/**
 * Procedural audio manager for Into The Dark.
 * All sounds are generated with Web Audio API — no external files needed.
 */

let ctx = null;
let masterGain = null;
let ambientNodes = null;
let initialized = false;

/**
 * Create a white noise AudioBuffer of a given duration.
 * @param {number} duration - Seconds
 * @returns {AudioBuffer}
 */
function createNoiseBuffer(duration) {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    return buffer;
}

/**
 * Play a noise burst through a filter with an envelope.
 * @param {object} opts
 */
function playNoiseBurst({ duration = 0.1, filterFreq = 3000, filterType = 'bandpass', filterQ = 1, attack = 0.005, decay = 0.05, volume = 0.3, detune = 0 }) {
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(duration + 0.1);
    if (detune) noise.detune.value = detune;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterFreq;
    filter.Q.value = filterQ;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + attack);
    gain.gain.linearRampToValueAtTime(0, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    noise.start(now);
    noise.stop(now + duration + 0.05);
}

/**
 * Play a tone with envelope shaping.
 * @param {object} opts
 */
function playTone({ freq = 440, type = 'sine', duration = 0.3, attack = 0.01, decay, volume = 0.2, detune = 0 }) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    if (detune) osc.detune.value = detune;

    const gain = ctx.createGain();
    const dec = decay !== undefined ? decay : duration * 0.8;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + attack);
    gain.gain.linearRampToValueAtTime(0, now + attack + dec);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.05);
}

/**
 * Initialize the audio context. Should be called from a user gesture handler.
 */
export function init() {
    if (initialized) {
        if (ctx.state === 'suspended') {
            ctx.resume();
        }
        return;
    }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.5;
    masterGain.connect(ctx.destination);
    initialized = true;
}

/**
 * Short noise footstep with slight pitch variation.
 */
export function playFootstep() {
    if (!initialized) return;
    const detune = (Math.random() - 0.5) * 400;
    playNoiseBurst({
        duration: 0.08,
        filterFreq: 800 + Math.random() * 400,
        filterType: 'lowpass',
        filterQ: 0.7,
        attack: 0.003,
        decay: 0.06,
        volume: 0.15,
        detune
    });
}

/**
 * UI click sound — short, snappy.
 */
export function playClick() {
    if (!initialized) return;
    playTone({ freq: 660, type: 'square', duration: 0.06, attack: 0.002, decay: 0.04, volume: 0.12 });
    playNoiseBurst({ duration: 0.04, filterFreq: 4000, filterType: 'highpass', filterQ: 0.5, attack: 0.002, volume: 0.06 });
}

/**
 * Horror stinger — descending tone with simulated reverb via delayed repeats.
 */
export function playStinger() {
    if (!initialized) return;
    const now = ctx.currentTime;

    // Main descending tone
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 1.5);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2000, now);
    filter.frequency.exponentialRampToValueAtTime(200, now + 1.5);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.05);
    gain.gain.linearRampToValueAtTime(0, now + 1.8);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + 2);

    // Simulated reverb: delayed quiet repeats
    for (let i = 1; i <= 4; i++) {
        const delayTime = i * 0.12;
        const vol = 0.15 / (i * 1.5);
        const dOsc = ctx.createOscillator();
        dOsc.type = 'sawtooth';
        dOsc.frequency.setValueAtTime(600, now + delayTime);
        dOsc.frequency.exponentialRampToValueAtTime(80, now + delayTime + 1.5);

        const dFilter = ctx.createBiquadFilter();
        dFilter.type = 'lowpass';
        dFilter.frequency.value = 1000 / i;

        const dGain = ctx.createGain();
        dGain.gain.setValueAtTime(0, now + delayTime);
        dGain.gain.linearRampToValueAtTime(vol, now + delayTime + 0.03);
        dGain.gain.linearRampToValueAtTime(0, now + delayTime + 1.5);

        dOsc.connect(dFilter);
        dFilter.connect(dGain);
        dGain.connect(masterGain);

        dOsc.start(now + delayTime);
        dOsc.stop(now + delayTime + 1.6);
    }

    // Impact noise burst
    playNoiseBurst({ duration: 0.3, filterFreq: 500, filterType: 'lowpass', filterQ: 2, attack: 0.005, volume: 0.2 });
}

/**
 * Looping dark ambient drone: low oscillator + filtered noise.
 */
export function playAmbient() {
    if (!initialized) return;
    if (ambientNodes) return; // Already playing

    const now = ctx.currentTime;

    // Low drone oscillator
    const droneOsc = ctx.createOscillator();
    droneOsc.type = 'sawtooth';
    droneOsc.frequency.value = 55;

    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 200;
    droneFilter.Q.value = 2;

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0, now);
    droneGain.gain.linearRampToValueAtTime(0.08, now + 2);

    // LFO to modulate the drone filter
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.15;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 60;
    lfo.connect(lfoGain);
    lfoGain.connect(droneFilter.frequency);

    droneOsc.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(masterGain);

    droneOsc.start(now);
    lfo.start(now);

    // Filtered noise bed
    const noiseDuration = 120;
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = createNoiseBuffer(noiseDuration);
    noiseSource.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 300;
    noiseFilter.Q.value = 3;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0, now);
    noiseGain.gain.linearRampToValueAtTime(0.04, now + 3);

    // Slow sweep on noise filter
    const noiseLfo = ctx.createOscillator();
    noiseLfo.type = 'sine';
    noiseLfo.frequency.value = 0.05;
    const noiseLfoGain = ctx.createGain();
    noiseLfoGain.gain.value = 150;
    noiseLfo.connect(noiseLfoGain);
    noiseLfoGain.connect(noiseFilter.frequency);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(masterGain);

    noiseSource.start(now);
    noiseLfo.start(now);

    ambientNodes = {
        droneOsc, droneGain, droneFilter, lfo, lfoGain,
        noiseSource, noiseFilter, noiseGain, noiseLfo, noiseLfoGain
    };
}

/**
 * Stop ambient drone with a fade-out.
 */
export function stopAmbient() {
    if (!initialized || !ambientNodes) return;
    const now = ctx.currentTime;
    const fadeOut = 1.5;

    ambientNodes.droneGain.gain.linearRampToValueAtTime(0, now + fadeOut);
    ambientNodes.noiseGain.gain.linearRampToValueAtTime(0, now + fadeOut);

    const nodes = ambientNodes;
    ambientNodes = null;

    setTimeout(() => {
        try {
            nodes.droneOsc.stop();
            nodes.lfo.stop();
            nodes.noiseSource.stop();
            nodes.noiseLfo.stop();
        } catch (_) {
            // Already stopped
        }
    }, (fadeOut + 0.2) * 1000);
}

/**
 * Tense rising tone for encounter start.
 */
export function playEncounterStart() {
    if (!initialized) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.8);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, now);
    filter.frequency.exponentialRampToValueAtTime(3000, now + 0.8);
    filter.Q.value = 4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.1);
    gain.gain.setValueAtTime(0.25, now + 0.6);
    gain.gain.linearRampToValueAtTime(0, now + 1.0);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + 1.1);

    // Sub rumble
    playTone({ freq: 60, type: 'sine', duration: 0.8, attack: 0.05, decay: 0.7, volume: 0.15 });
}

/**
 * Harsh buzz for encounter failure.
 */
export function playEncounterFail() {
    if (!initialized) return;
    const now = ctx.currentTime;

    // Harsh distorted buzz
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = 90;

    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.value = 93; // Slight detuning for harshness

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.02);
    gain.gain.setValueAtTime(0.3, now + 0.3);
    gain.gain.linearRampToValueAtTime(0, now + 0.6);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 800;
    filter.Q.value = 5;

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.7);
    osc2.stop(now + 0.7);

    // Noise burst
    playNoiseBurst({ duration: 0.4, filterFreq: 600, filterType: 'lowpass', filterQ: 3, attack: 0.01, volume: 0.2 });
}

/**
 * Brief relief chord for encounter success.
 */
export function playEncounterSuccess() {
    if (!initialized) return;

    // A minor-ish chord resolving to something warmer
    const freqs = [330, 415, 494]; // E4, Ab4, B4
    freqs.forEach((freq, i) => {
        playTone({
            freq,
            type: 'triangle',
            duration: 0.6,
            attack: 0.02 + i * 0.03,
            decay: 0.5,
            volume: 0.12
        });
    });

    // Soft high shimmer
    playNoiseBurst({
        duration: 0.3,
        filterFreq: 6000,
        filterType: 'bandpass',
        filterQ: 8,
        attack: 0.05,
        volume: 0.04
    });
}

/**
 * Eerie whisper-like filtered noise for low sanity.
 */
export function playSanityWhisper() {
    if (!initialized) return;
    const now = ctx.currentTime;

    const duration = 1.2;
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = createNoiseBuffer(duration + 0.2);

    // Narrow bandpass to create voice-like formant
    const formant1 = ctx.createBiquadFilter();
    formant1.type = 'bandpass';
    formant1.frequency.value = 800 + Math.random() * 600;
    formant1.Q.value = 12;

    const formant2 = ctx.createBiquadFilter();
    formant2.type = 'bandpass';
    formant2.frequency.value = 2200 + Math.random() * 800;
    formant2.Q.value = 10;

    // Tremolo for "whispering" effect
    const tremolo = ctx.createOscillator();
    tremolo.type = 'sine';
    tremolo.frequency.value = 6 + Math.random() * 8;
    const tremoloGain = ctx.createGain();
    tremoloGain.gain.value = 0.06;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.15);
    gain.gain.setValueAtTime(0.12, now + 0.4);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.6);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.8);
    gain.gain.linearRampToValueAtTime(0, now + duration);

    tremolo.connect(tremoloGain);
    tremoloGain.connect(gain.gain);

    // Split noise through two formants and merge
    const merger = ctx.createGain();
    merger.gain.value = 1;

    noiseSource.connect(formant1);
    noiseSource.connect(formant2);
    formant1.connect(merger);
    formant2.connect(merger);
    merger.connect(gain);
    gain.connect(masterGain);

    noiseSource.start(now);
    tremolo.start(now);
    noiseSource.stop(now + duration + 0.1);
    tremolo.stop(now + duration + 0.1);
}

/**
 * Ethereal ascending tone for prestige/rebirth.
 */
export function playPrestige() {
    if (!initialized) return;
    const now = ctx.currentTime;

    // Ascending shimmer — multiple sine tones rising
    const baseFreqs = [220, 330, 440, 554];
    baseFreqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.15);
        osc.frequency.exponentialRampToValueAtTime(freq * 2, now + i * 0.15 + 1.5);

        const gain = ctx.createGain();
        const startTime = now + i * 0.15;
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(0.1, startTime + 0.1);
        gain.gain.setValueAtTime(0.1, startTime + 1.0);
        gain.gain.linearRampToValueAtTime(0, startTime + 1.8);

        osc.connect(gain);
        gain.connect(masterGain);

        osc.start(startTime);
        osc.stop(startTime + 2.0);
    });

    // High-frequency noise shimmer
    playNoiseBurst({
        duration: 1.5,
        filterFreq: 8000,
        filterType: 'bandpass',
        filterQ: 6,
        attack: 0.3,
        volume: 0.05
    });
}

/**
 * Set master volume.
 * @param {number} v - Volume between 0 and 1
 */
export function setVolume(v) {
    if (!initialized) return;
    const clamped = Math.max(0, Math.min(1, v));
    masterGain.gain.setValueAtTime(clamped, ctx.currentTime);
}

/**
 * Update ambient audio parameters based on game state.
 * Lower zones = lower cutoff, lower sanity = louder noise bed.
 * @param {number} zone - Current zone index (0-7)
 * @param {number} sanityPct - Sanity percentage (0-100)
 */
export function updateAmbient(zone, sanityPct) {
    if (!initialized || !ambientNodes) return;

    const now = ctx.currentTime;
    const smoothTime = 0.5;

    // Drone filter cutoff: higher zones = lower cutoff (darker sound)
    const baseCutoff = 200;
    const cutoffRange = 300;
    const cutoff = baseCutoff - (zone / 7) * cutoffRange + 100;
    ambientNodes.droneFilter.frequency.linearRampToValueAtTime(
        Math.max(60, cutoff), now + smoothTime
    );

    // Drone volume: slightly louder in later zones
    const droneVol = 0.06 + (zone / 7) * 0.06;
    ambientNodes.droneGain.gain.linearRampToValueAtTime(droneVol, now + smoothTime);

    // Noise bed volume: louder at lower sanity
    const sanityFactor = 1 - (sanityPct / 100);
    const noiseVol = 0.03 + sanityFactor * 0.08;
    ambientNodes.noiseGain.gain.linearRampToValueAtTime(noiseVol, now + smoothTime);

    // Noise filter: lower sanity = wider band (more unsettling)
    const noiseFreq = 300 + sanityFactor * 400;
    const noiseQ = 3 - sanityFactor * 2;
    ambientNodes.noiseFilter.frequency.linearRampToValueAtTime(noiseFreq, now + smoothTime);
    ambientNodes.noiseFilter.Q.linearRampToValueAtTime(Math.max(0.5, noiseQ), now + smoothTime);
}

/**
 * Play a collapse stinger — harsher than regular stinger.
 */
export function playCollapseStinger() {
    if (!initialized) return;
    const now = ctx.currentTime;

    // Low impact
    playTone({ freq: 40, type: 'sawtooth', duration: 0.8, attack: 0.01, decay: 0.7, volume: 0.3 });
    playTone({ freq: 55, type: 'square', duration: 0.6, attack: 0.01, decay: 0.5, volume: 0.2 });

    // Harsh noise
    playNoiseBurst({ duration: 0.5, filterFreq: 400, filterType: 'lowpass', filterQ: 4, attack: 0.01, volume: 0.25 });
}
