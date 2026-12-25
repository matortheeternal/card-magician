import FullArtFrame from './FullArtFrame.js';
import hasPlainLayout from './hasPlainLayout.js';

const TYPE_BAR_POSITION = '0 32px';
const DKA_SIZES = {
    standard: { width: 322, height: 410 },
};

export default class DKAFrame extends FullArtFrame {
    static matches(card) {
        return card.frame === 'dka' && hasPlainLayout(card);
    }

    get artSizes() {
        return DKA_SIZES;
    }

    get frameId() {
        return 'dka';
    }

    get boxesImage() {
        return this.resolveAssetPath('element/dka/film.webp');
    }

    get frameLayers() {
        return [
            { name: 'type-bar', mask: 'type_bar', position: TYPE_BAR_POSITION },
            { mask: 'frame' },
        ];
    }

    get nyxLayers() {
        return [
            { name: 'type-bar', mask: 'nyx_type_bar', position: TYPE_BAR_POSITION },
            { mask: 'frame' },
        ];
    }
}
