import CardFrame from '../../Frame/src/CardFrame.js';
import Border from '../../Frame/src/mixins/Border.js';
import Frame from '../../Frame/src/mixins/Frame.js';

const STAMP_SHAPES = new Set(['round', 'triangle']);

export default class AttractionFrame extends CardFrame.with(Border, Frame) {
    static matches() {
        return true;
    }

    resolveAttractionAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get artSize() {
        return 'borderless';
    }

    get artDimensions() {
        return { width: 375, height: 482 };
    }

    get bottomEdge() {
        const shape = this.card.resolvedStamp?.backing;
        return STAMP_SHAPES.has(shape) ? shape : 'standard';
    }

    get footerOverBorder() {
        return true;
    }

    get borderMaskUrl() {
        return this.resolveAttractionAssetPath(`mask/border/${this.bottomEdge}.webp`);
    }

    get frameId() {
        return 'attraction';
    }

    resolveFrame() {
        const url = this.resolveAttractionAssetPath(`frame/${this.bottomEdge}.webp`);
        return this.background(this.frameId, url);
    }
}
