/**
 * A simple duration-based timer.
 */
export class Timer {
    /**
     * @param {number} duration - Duration in seconds
     */
    constructor(duration) {
        this.duration = duration;
        this.elapsed = 0;
    }

    /**
     * Advance the timer by dt seconds.
     * @param {number} dt - Delta time in seconds
     */
    update(dt) {
        this.elapsed += dt;
    }

    /**
     * Returns true when the timer has reached or exceeded its duration.
     * @returns {boolean}
     */
    isDone() {
        return this.elapsed >= this.duration;
    }

    /**
     * Reset the timer. Optionally set a new duration.
     * @param {number} [newDuration] - New duration in seconds
     */
    reset(newDuration) {
        this.elapsed = 0;
        if (newDuration !== undefined) {
            this.duration = newDuration;
        }
    }

    /**
     * Returns the progress as a fraction from 0 to 1.
     * Clamped so it never exceeds 1.
     * @returns {number}
     */
    progress() {
        if (this.duration <= 0) return 1;
        return Math.min(this.elapsed / this.duration, 1);
    }
}

/**
 * A cooldown that must elapse before an action can be performed again.
 */
export class Cooldown {
    /**
     * @param {number} cooldownTime - Cooldown duration in seconds
     */
    constructor(cooldownTime) {
        this.cooldownTime = cooldownTime;
        this.elapsed = cooldownTime; // Start ready
    }

    /**
     * Advance the cooldown by dt seconds.
     * @param {number} dt - Delta time in seconds
     */
    update(dt) {
        this.elapsed += dt;
    }

    /**
     * Returns true if the cooldown has fully elapsed and the action is available.
     * @returns {boolean}
     */
    ready() {
        return this.elapsed >= this.cooldownTime;
    }

    /**
     * Start the cooldown period. Resets elapsed to 0.
     */
    trigger() {
        this.elapsed = 0;
    }

    /**
     * Reset the cooldown so it is immediately ready.
     */
    reset() {
        this.elapsed = this.cooldownTime;
    }
}
