import BaseWalkerFrame from './BaseWalkerFrame.js';
import Border from '../../Frame/src/mixins/Border.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import EtchedLook from '../../Frame/src/mixins/EtchedLook.js';
import WalkerAbilities from './WalkerAbilities.js';

export default class EtchedWalkerFrame extends BaseWalkerFrame.with(
    Border,
    Frame,
    WalkerAbilities,
    EtchedLook,
) {
    static matches(card) {
        return card.frame === 'etched' && !card.isDFC?.() && !card.hasFaceSymbol?.();
    }

    get artSizes() {
        return {
            etched: { width: 324, height: this.frameHeight === 'tall' ? 204 : 240 },
        };
    }

    get artSize() {
        return 'etched';
    }

    resolveEtchedPath(path) {
        return this.resolveWalkerAssetPath(`etched/${path}`);
    }

    /* --- BORDER --- */
    get borderMaskUrl() {
        return this.resolveEtchedPath(`mask/border/${this.stampShape}.webp`);
    }

    /* --- FRAME --- */
    get frameFolder() {
        return this.resolveEtchedPath(`frame/${this.frameHeight}/${this.stampShape}`);
    }

    get frameBlendMaskFolder() {
        return this.resolveEtchedPath(`mask/${this.frameHeight}`);
    }

    get frameHasLandTemplates() {
        return false;
    }

    blendMaskUrl(name) {
        return `${this.blendMaskFolder}/blend_${name}_${this.stampShape}.webp`;
    }

    get multicolorBlendMaskUrl() {
        return this.blendMaskUrl('multicolor');
    }

    get hybridBlendMaskUrl() {
        return this.blendMaskUrl('hybrid');
    }

    get artifactBlendMaskUrl() {
        return this.blendMaskUrl('artifact');
    }

    maskFrame(image) {
        return image;
    }

    /* --- TEXT BOX --- */
    resolveAbilityBorder(type) {
        return this.resolveWalkerAssetPath(`borderless/stripe/light/${type}.webp`);
    }
}
