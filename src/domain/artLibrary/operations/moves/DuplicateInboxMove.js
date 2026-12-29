import { METADATA_FIELDS } from '../../ArtAsset.js';
import ArtMove from './ArtMove.js';

function missingCredits(kept, arrival) {
    const credits = {};
    for (const field of METADATA_FIELDS)
        if (!kept[field] && arrival[field]) credits[field] = arrival[field];
    return credits;
}

function findKeptCopy(library, hash) {
    return library.assets.find(other => other.hash === hash && !other.root.isInbox);
}

export default class DuplicateInboxMove extends ArtMove {
    static recognize({ library, asset, hash }) {
        if (!asset.root.isInbox) return null;
        const kept = findKeptCopy(library, hash);
        return kept ? { kept } : null;
    }

    async apply() {
        const { kept } = this.match;
        const credits = missingCredits(kept, this.asset);
        this.library.applyCredits([{ asset: kept, credits }]);
        const { failed } = await this.library.trash([this.asset]);
        if (failed) throw new Error(`Could not trash the copy ${this.asset.filename}`);
        return 'duplicate';
    }
}
