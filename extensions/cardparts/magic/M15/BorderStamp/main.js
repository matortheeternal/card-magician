import StampModule from '../Stamp/main.js';

const DEFAULT_BORDER_COLOR = '#000000';

export default class BorderStampModule extends StampModule {
    async prepareBacking(card) {
        const backing = card.resolvedStamp?.backing;
        if (!backing) return;
        const mask = this.resolveAsset(`tab/${backing}.png`);
        const tab = this.maskColor(mask, card.borderColor || DEFAULT_BORDER_COLOR);
        this.tabUrl = await tab.publish();
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, 'borderColor', () => this.updateStamp(card));
    }

    renderBacking() {
        return `<img class="stamp-backing" src="${this.tabUrl}" />`;
    }
}
