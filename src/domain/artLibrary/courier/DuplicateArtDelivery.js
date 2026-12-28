import ArtDelivery from './ArtDelivery.js';

function missingCredits(asset, credits) {
    const missing = {};
    for (const [field, value] of Object.entries(credits))
        if (!asset[field]) missing[field] = value;
    return missing;
}

export default class DuplicateArtDelivery extends ArtDelivery {
    static recognize({ library, hash }) {
        const asset = library.assets.find(other => other.hash === hash);
        return asset ? { asset } : null;
    }

    async collect() {
        const { asset } = this.match;
        const credits = missingCredits(asset, this.credits);
        if (Object.keys(credits).length) this.library.applyCredits([{ asset, credits }]);
        await this.discardDownload();
        return { isDuplicate: true, asset };
    }
}
