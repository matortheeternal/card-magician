import BeyondSymbol from '../../Frame/src/mixins/BeyondSymbol.js';
import Crowns from '../../Frame/src/mixins/Crowns.js';
import Node from '../../Frame/src/mixins/Node.js';
import SagaCreatureFrame from './SagaCreatureFrame.js';

export default class UniversesBeyondSagaBackFrame extends SagaCreatureFrame.with(
    Node,
    Crowns,
    BeyondSymbol,
) {
    static matches(card) {
        return card.ubStyle === 'standard' && Boolean(card.isBackDFC?.());
    }

    get frameSubfolder() {
        return 'beyond_back';
    }

    get frameBlendMaskFolder() {
        return this.resolveSagaAssetPath('mask/beyond_back');
    }

    get bannerRightMaskUrl() {
        return `${this.frameBlendMaskFolder}/blend_banner_right.webp`;
    }

    coloredBlend(folder, card, options) {
        const image = super.coloredBlend(folder, card, options);
        const { colors } = card.colorIdentity;
        if (folder !== this.frameFolder || !this.isTwoColor(card)) return image;
        const [, second] = this.getHybridOrder(card, colors[0].char, colors[1].char);
        const secondFrame = this.resolveColorKey(folder, second, options);
        return this.ctx.maskedBlend(image, secondFrame, this.bannerRightMaskUrl);
    }

    get crownMasks() {
        return [
            ...super.crownMasks,
            this.resolveSagaAssetPath('mask/crown/beyond_back.webp'),
        ];
    }

    get crownFolder() {
        return this.resolveAssetPath('element/crown/beyond_nyx');
    }

    get crownBlendMaskSubfolder() {
        return 'standard';
    }

    get ptSubfolder() {
        return 'beyond_back';
    }

    get stampBackingFolder() {
        const path = `element/stamp/${this.stampBackingSubfolder}/beyond`;
        return this.resolveSagaAssetPath(path);
    }
}
