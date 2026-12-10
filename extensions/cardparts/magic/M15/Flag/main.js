import coloredAsset from '../Color/src/coloredAsset.js';
import imageUrl from '../Color/src/imageUrl.js';

const L = localize('module-M15-flag');

export default class FlagModule extends CardMagicianModule {
    static createFields() {
        return [
            { id: 'flagLeft', label: L`Flag Left` },
            { id: 'flagRight', label: L`Flag Right` }
        ];
    }

    async updateFlagStyle(card) {
        const folder = card.id === 'back' ? 'back' : 'front';
        const pathFor = key => this.resolveAsset(`${folder}/${key}.png`);
        const url = await imageUrl(coloredAsset(this, card.getCardColorKey(), pathFor));
        this.flagStyle = `background-image: url('${url}')`;
        this.requestRender();
    }

    updateShowFlag(card) {
        card.showFlag = (card.isFrontDFC?.() && !card.isTransform?.())
            || (card.isBackDFC?.() && !card.parent().front.isTransform?.());
        changed(card, 'showFlag');
    }

    async updateFlagRightHTML(card) {
        this.flagRightHTML = card.textToHTML(card.flagRight);
        this.requestRender();
    }

    bind(card, watch) {
        watch(card, 'flagRight', () => this.updateFlagRightHTML(card));
        watch(card, ['colorIdentity', 'superType'], () => this.updateFlagStyle(card));
        watch(card, ['rulesText', 'parent'], () => this.updateShowFlag(card));
        watch(card, ['showFlag', 'flagLeft'], () => this.requestRender());
    }

    render(card) {
        if (!card.showFlag) return;
        return (
            `<div class="flag" style="${this.flagStyle}">
                <div class="flag-left">${this.escapeHTML(card.flagLeft)}</div>
                <div class="flag-right">${this.flagRightHTML}</div>
            </div>`
        );
    }
}
