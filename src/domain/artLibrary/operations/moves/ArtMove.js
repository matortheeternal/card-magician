export default class ArtMove {
    static recognize() {
        return null;
    }

    constructor({ library, asset, root, hash }, match) {
        this.library = library;
        this.asset = asset;
        this.root = root;
        this.hash = hash;
        this.match = match;
    }

    async apply() {
        throw new Error(`${this.constructor.name} does not implement apply`);
    }
}
