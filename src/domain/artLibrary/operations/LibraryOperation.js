export default class LibraryOperation {
    items = [];
    skipped = [];

    constructor(library) {
        this.library = library;
    }

    plan(assets) {
        for (const asset of assets) this.planAsset(asset);
        return this;
    }

    planAsset(asset) {
        const reason = this.skipReason(asset);
        if (reason) {
            this.skipped.push({ asset, reason });
            return;
        }
        this.items.push(this.planItem(asset));
    }

    skipReason() {
        return null;
    }

    planItem(asset) {
        return { asset };
    }

    async execute(onProgress = () => {}) {
        const result = { done: [], skipped: [...this.skipped], failed: [] };
        for (const item of this.items) {
            await this.run(item, result);
            onProgress(item);
        }
        changed(this.library, 'assets');
        return result;
    }

    async run(item, result) {
        try {
            this.record(result, item, await this.apply(item));
        } catch (error) {
            log('art-library').warn(`Could not change ${item.asset.location}`, error);
            result.failed.push({ asset: item.asset, error });
        }
    }

    record(result, item, skipReason) {
        if (!skipReason) {
            result.done.push(item);
            return;
        }
        result.skipped.push({ asset: item.asset, reason: skipReason });
    }

    async apply() {
        throw new Error(`${this.constructor.name} does not implement apply`);
    }
}
