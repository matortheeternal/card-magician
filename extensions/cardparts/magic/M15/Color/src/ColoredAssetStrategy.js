export default class ColoredAssetStrategy {
    static matches() {
        return false;
    }

    constructor(ctx, color, pathFor) {
        this.ctx = ctx;
        this.color = color;
        this.pathFor = pathFor;
    }

    resolve() {
        throw new Error(`${this.constructor.name} must implement resolve()`);
    }
}
