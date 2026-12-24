import coloredAsset from '../Color/src/coloredAsset.js';
import imageUrl from '../Color/src/imageUrl.js';
import {
    flagColorFace, getOtherFace, resolveFlagLeft, resolveFlagRight, shouldShowFlag
} from './src/computeFlag.js';

const L = localize('module-M15-flag');
const OTHER_FACE_FIELDS = [
    'superType', 'subType', 'manaCost', 'symbolOrder', 'rulesText', 'faceSymbol',
    'colorIdentity'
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
        const colorKey = flagColorFace(card).getCardColorKey();
        const url = await imageUrl(coloredAsset(this, colorKey, pathFor));
        this.flagStyle = `background-image: url('${url}')`;
        this.requestRender();
    }

    updateShowFlag(card) {
        card.showFlag = shouldShowFlag(card);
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
            this.updateFlagStyle(card);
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
            this.updateFlagStyle(card);
            this.updateShowFlag(card);
            this.updateFlagContent(card);
        });
        watch(card, ['rulesText', 'faceSymbol'], () => this.updateShowFlag(card));
        watch(card, 'showFlag', () => this.requestRender());
    }

    render(card) {
        if (!card.showFlag) return;
        const left = this.escapeHTML(this.flagLeftText);
        const right = this.flagRightHTML;
        return (
            `<div class="flag" style="${this.flagStyle}">
                <auto-fit-line class="flag-left" min="8">${left}</auto-fit-line>
                <auto-fit-line class="flag-right" min="8">${right}</auto-fit-line>
            </div>`
        );
    }
}
