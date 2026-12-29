import CardFrame from '../../Frame/src/CardFrame.js';
import Border from '../../Frame/src/mixins/Border.js';
import Frame from '../../Frame/src/mixins/Frame.js';

export default class SchemeCardFrame extends CardFrame.with(Border, Frame) {
    resolveAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get frameId() {
        return `scheme-${this.look}`;
    }

    async resolveFrame() {
        return this.background(
            this.frameId,
            this.resolveAssetPath(`frame/${this.look}.webp`)
        );
    }

    get borderMaskFilename() {
        return `${this.look}.webp`;
    }

    get borderCutMasks() {
        return [];
    }

    get footerOverBorder() {
        return true;
    }

    get hasArtistFooter() {
        return false;
    }
}
