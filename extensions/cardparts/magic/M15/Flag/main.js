import coloredAsset from '../Color/src/coloredAsset.js';
import imageUrl from '../Color/src/imageUrl.js';
import {
    getOtherFace, resolveFlagLeft, resolveFlagRight
} from './src/computeFlag.js';

const L = localize('module-M15-flag');
const OTHER_FACE_FIELDS = [
    'superType', 'subType', 'manaCost', 'symbolOrder', 'rulesText'
];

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

    updateFlagContent(card) {
        this.flagLeftText = resolveFlagLeft(card);
        this.flagRightHTML = card.textToHTML?.(resolveFlagRight(card)) ?? '';
        this.requestRender();
    }

    syncOtherFaceWatch(card, watch) {
        const otherFace = getOtherFace(card);
        if (otherFace === this.watchedOtherFace) return;
        this.otherFaceWatcher?.remove();
        this.otherFaceWatcher = null;
        this.watchedOtherFace = otherFace;
        if (!otherFace) return;
        this.otherFaceWatcher = watch(otherFace, OTHER_FACE_FIELDS, () => {
            this.updateShowFlag(card);
            this.updateFlagContent(card);
        });
    }

    bind(card, watch) {
        this.syncOtherFaceWatch(card, watch);
        watch(card, ['flagLeft', 'flagRight'], () => this.updateFlagContent(card));
        watch(card, ['colorIdentity', 'superType'], () => this.updateFlagStyle(card));
        watch(card, 'parent', () => {
            this.syncOtherFaceWatch(card, watch);
            this.updateShowFlag(card);
            this.updateFlagContent(card);
        });
        watch(card, 'rulesText', () => this.updateShowFlag(card));
        watch(card, 'showFlag', () => this.requestRender());
    }

    render(card) {
        if (!card.showFlag) return;
        return (
            `<div class="flag" style="${this.flagStyle}">
                <div class="flag-left">${this.escapeHTML(this.flagLeftText)}</div>
                <div class="flag-right">${this.flagRightHTML}</div>
            </div>`
        );
    }
}
