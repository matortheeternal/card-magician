import WalkerFrame from './WalkerFrame.js';

export default class BlackPromoFrame extends WalkerFrame {
    static matches(card) {
        return card.frame === 'blackPromo';
    }

    /* --- FRAME --- */
    get frameId() {
        return 'black-promo';
    }

    coloredBlend(folder) {
        return `${folder}/promo.webp`;
    }

    /* --- BORDER --- */
    get borderMaskFilename() {
        return `${this.frameSubfolder}-promo.webp`;
    }

    /* --- ABILITIES --- */
    resolveCostIcon(type) {
        return this.resolveAssetPath(`loyalty/${type}.webp`);
    }

    async resolveAbilities() {
        const { id, style } = await super.resolveAbilities();
        const loyalty = `url("${this.resolveCostIcon('loyalty')}")`;
        return { id, style: { ...style, '--walker-loyalty-bg': loyalty } };
    }

    /* --- FOOTER --- */
    async resolveFooterColor() {
        if (!this.hasLightFooter) return super.resolveFooterColor();
        return { id: 'footer-color', style: { '--footer-color': '#a9a89f' } };
    }
}
