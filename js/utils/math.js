/**
 * Linear interpolation between a and b by factor t.
 * @param {number} a - Start value
 * @param {number} b - End value
 * @param {number} t - Interpolation factor (0..1)
 * @returns {number}
 */
export function lerp(a, b, t) {
    return a + (b - a) * t;
}

/**
 * Clamp a value between min and max.
 * @param {number} val
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val;
}

/**
 * Smooth ease-in-out (cubic).
 * @param {number} t - Progress 0..1
 * @returns {number}
 */
export function easeInOut(t) {
    return t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Ease-in (quadratic).
 * @param {number} t - Progress 0..1
 * @returns {number}
 */
export function easeIn(t) {
    return t * t;
}

/**
 * Ease-out (quadratic).
 * @param {number} t - Progress 0..1
 * @returns {number}
 */
export function easeOut(t) {
    return 1 - (1 - t) * (1 - t);
}

/**
 * Random float in range [min, max).
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function randRange(min, max) {
    return min + Math.random() * (max - min);
}

/**
 * Random integer in range [min, max] (inclusive).
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function randInt(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Returns true with the given probability.
 * @param {number} probability - Value between 0 and 1
 * @returns {boolean}
 */
export function chance(probability) {
    return Math.random() < probability;
}
