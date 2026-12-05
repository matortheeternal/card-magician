import StampModule from '../Stamp/main.js';

export default class BorderStampModule extends StampModule {
    async prepareBacking(card) {
        const backing = card.resolvedStamp?.backing;
        if (!backing) return;
        const mask = this.resolveAsset(`tab/${backing}.png`);
        const borderColor = activeGame.borderColors.colorFor(card.resolved.borderColor);
        const tab = this.maskColor(mask, borderColor);
        this.tabUrl = await tab.publish();
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, ['borderColor', 'superType', 'subType', 'rulesText'],
              () => this.updateStamp(card));
        watch(activeProject, 'defaultBorderColor', () => this.updateStamp(card));
        watch(activeGame.borderColors, 'presets', () => this.updateStamp(card));
    }

    renderBacking() {
        return `<img class="stamp-backing" src="${this.tabUrl}" />`;
    }
}
