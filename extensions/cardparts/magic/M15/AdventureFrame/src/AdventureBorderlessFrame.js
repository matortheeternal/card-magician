import BorderlessFrame from '../../Frame/src/BorderlessFrame.js';
import BookPages from './mixins/BookPages.js';

export default class AdventureBorderlessFrame extends BorderlessFrame.with(BookPages) {
    static matches(card) {
        return card.artSize === 'borderless' && card.frame !== 'spotlight';
    }

    get mixins() {
        return [BookPages, ...super.mixins.filter(mixin => mixin !== BookPages)];
    }

    resolveBorderlessPath(path) {
        return new URL(`../assets/borderless/${path}`, import.meta.url).pathname;
    }

    get frameId() {
        return this.isReversed ? 'reversed' : 'adventure';
    }

    get lookFolder() {
        return 'borderless dark';
    }

    get barLook() {
        return this.isLand ? 'land' : 'spell';
    }

    get isNotched() {
        return false;
    }

    /* --- BORDER --- */
    get borderMaskUrl() {
        return this.resolveBorderlessPath(`mask/border/${this.borderMaskFilename}`);
    }

    /* --- FRAME --- */
    get frameFolder() {
        const shape = this.stampShape ?? 'standard';
        return this.resolveBorderlessPath(`frame/${this.barLook}/${shape}`);
    }

    get frameBlendMaskFolder() {
        return this.resolveBorderlessPath(`mask/${this.barLook}`);
    }

    get isColorlessLand() {
        return this.isLand && !this.card.colorIdentity?.colors?.length;
    }

    get frameHasLandTemplates() {
        return this.isColorlessLand;
    }

    /* --- PAGES --- */
    getColorSplitMask(options) {
        return options.blendCoords ? null : super.getColorSplitMask(options);
    }
}
