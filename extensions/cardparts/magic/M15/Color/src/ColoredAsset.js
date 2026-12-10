export default class ColoredAsset {
    static matches() {
        return false;
    }

    constructor(ctx, key, pathFor) {
        this.ctx = ctx;
        this.key = key;
        this.pathFor = pathFor;
    }

    resolve() {
        throw new Error(`${this.constructor.name} must implement resolve()`);
    }
}
