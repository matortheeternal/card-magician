export default class AttemptLimiter {
    #failures = [];

    constructor({ limit = 10, windowMs = 10 * 60 * 1000 } = {}) {
        Object.assign(this, { limit, windowMs });
    }

    get blocked() {
        const since = Date.now() - this.windowMs;
        this.#failures = this.#failures.filter(time => time > since);
        return this.#failures.length >= this.limit;
    }

    recordFailure() {
        this.#failures.push(Date.now());
    }
}
