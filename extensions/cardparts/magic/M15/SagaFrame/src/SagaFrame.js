import CardFrame from '../../Frame/src/CardFrame.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import TrimMasks from '../../Frame/src/mixins/TrimMasks.js';
import VehicleTrim from '../../Frame/src/mixins/VehicleTrim.js';
import SnowTrim from '../../Frame/src/mixins/SnowTrim.js';
import Border from '../../Frame/src/mixins/Border.js';
import Node from '../../Frame/src/mixins/Node.js';
import Crowns from '../../Frame/src/mixins/Crowns.js';
import PT from '../../Frame/src/mixins/PT.js';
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
    get isNotched() {
        return Boolean(this.card.showNotchPT);
    }

    get frameSubfolder() {
        if (this.card.isBackDFC?.())
            return 'back';
        if (this.isNotched)
            return 'notched';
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

    get bannerRightBlendMaskUrl() {
        return `${this.frameBlendMaskFolder}/blend_banner_right.webp`;
    }

    get frameFolder() {
        return this.resolveSagaAssetPath(`frame/${this.frameSubfolder}`);
    }

    async resolveFrame(card) {
        let image = this.coloredBlend(this.frameFolder, card, {
            ext: this.frameExt,
            blendMaskFolder: this.frameBlendMaskFolder,
            hasLandTemplates: this.frameHasLandTemplates,
            hasClearVariant: true
        });
        const colors = card.colorIdentity.colors;
        if (this.isTwoColor(card)) {
            const [, c2] = this.getHybridOrder(card, colors[0].char, colors[1].char);
            const c2Frame = this.resolveColorKey(this.frameFolder, c2, {
                ext: this.frameExt,
                hasLandTemplates: this.frameHasLandTemplates,
            });
            image = this.ctx.maskedBlend(image, c2Frame, this.bannerRightBlendMaskUrl);
        }
        const maskedImg = this.applyMasks(this.maskFrame(image), this.frameCutMasks);
        return this.background(this.frameId, maskedImg);
    }

    // --- TRIM MASKS ---
    get trimMaskFilename() {
        if (this.card.isCreature?.()) return 'creature.webp';
        if (this.isNotched) return 'notched.webp';
        return 'saga.webp';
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
