import FullArtFrame from './FullArtFrame.js';
import hasPlainLayout from './hasPlainLayout.js';

const SIDES_POSITION = '0 52.5px';

export default class PromoFrame extends FullArtFrame {
    static matches(card) {
        return card.frame === 'promo' && hasPlainLayout(card);
    }

    get frameId() {
        return 'promo';
    }

    get boxesImage() {
        return this.resolveAssetPath('element/promo/outline.webp');
    }

    get frameLayers() {
        return [
            { name: 'sides', mask: 'sides', position: SIDES_POSITION },
            { mask: 'frame' },
        ];
    }

    get nyxLayers() {
        return [
            { name: 'sides', mask: 'nyx_sides', position: SIDES_POSITION },
            { mask: 'frame' },
        ];
    }
}
