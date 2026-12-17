import CardFrame from '../../Frame/src/CardFrame.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import TrimMasks from '../../Frame/src/mixins/TrimMasks.js';
import VehicleTrim from '../../Frame/src/mixins/VehicleTrim.js';
import SnowTrim from '../../Frame/src/mixins/SnowTrim.js';
import Border from '../../Frame/src/mixins/Border.js';
import Node from '../../Frame/src/mixins/Node.js';
import Crowns from '../../Frame/src/mixins/Crowns.js';
import PT from '../../Frame/src/mixins/PT.js';
import Bookmark from './Bookmark.js';
import NyxTrim from '../../Frame/src/mixins/NyxTrim.js';
import PathTrim from '../../Frame/src/mixins/PathTrim.js';
import BookmarkStripe from './BookmarkStripe.js';

export default class SagaFrame extends CardFrame.with(
    Frame,
    TrimMasks,
    VehicleTrim,
    SnowTrim,
    NyxTrim,
    PathTrim,
    Border,
    Node,
    Crowns,
    Bookmark,
    BookmarkStripe,
    PT,
) {
    static matches() {
        return true;
    }

    get artDimensions() {
        return { width: 158, height: 446 };
    }

    resolveSagaAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    // --- FRAME ---
    get frameSubfolder() {
        if (this.card.isBackDFC?.())
            return 'back';
        if (this.card.hasFaceSymbol?.() || this.card.isFrontDFC?.())
            return 'front';
        return 'saga';
    }

    get frameMaskFolder() {
        return this.resolveSagaAssetPath(`mask/frame`);
    }

    get frameMaskFilename() {
        return 'saga.webp';
    }

    get frameBlendMaskFolder() {
        return this.resolveSagaAssetPath(`mask/${this.frameSubfolder}`);
    }

    get frameFolder() {
        return this.resolveSagaAssetPath(`frame/${this.frameSubfolder}`);
    }

    // --- TRIM MASKS ---
    get trimMaskFilename() {
        return this.card.isCreature?.() ? 'creature.webp' : 'saga.webp';
    }

    get trimMaskUrl() {
        const trimMaskPath = `mask/${this.trimMaskFolder}/${this.trimMaskFilename}`;
        return this.resolveSagaAssetPath(trimMaskPath);
    }

    get nyxFolder() {
        if (this.card.nyxStyle === 'standard')
            return this.resolveSagaAssetPath('element/nyx/standard');
        return super.nyxFolder;
    }
}
