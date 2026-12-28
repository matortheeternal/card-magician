const STEP_DISTANCE = 40;

export default class WheelSteps {
    #distance = 0;

    add(delta) {
        if (delta * this.#distance < 0) this.#distance = 0;
        this.#distance += delta;
        if (Math.abs(this.#distance) < STEP_DISTANCE) return 0;
        this.#distance = 0;
        return -Math.sign(delta);
    }
}
