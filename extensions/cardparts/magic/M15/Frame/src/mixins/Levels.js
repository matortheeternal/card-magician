import coloredAsset from '../../../Color/src/coloredAsset.js';
import imageUrl from '../../../Color/src/imageUrl.js';
import activeTextStructure from '../activeTextStructure.js';

const LevelsMixin = {
    get levelsSubfolder() {
        return this.card.isBackDFC?.() ? 'back' : 'standard';
    },

    get levelsFolder() {
        return this.resolveAssetPath(`element/levelbox`);
    },

    getLevelKey(card) {
        if (card.colorIdentity.isHybrid()) return 'c';
        return card.getCardColorKey();
    },

    get transparentLevels() {
        if (this.artSize !== 'spacecraft') return null;
        return [1, 0.15, 0.5, 0.85];
    },

    async resolveLevel(card, level) {
        const pathFor = key => `${this.levelsFolder}/${level}/${key}.webp`;
        const image = coloredAsset(this.ctx, this.getLevelKey(card), pathFor);
        if (!this.transparentLevels) return imageUrl(image);
        const opacityValue = this.transparentLevels[level];
        return this.ctx.makeTransparent(image, opacityValue).publish();
    },

    async resolveLevels(card) {
        const structure = activeTextStructure(card);
        if (structure !== 'leveler' && structure !== 'station') return;
        const style = {
            '--level-0-bg': `url("${await this.resolveLevel(card, 0)}")`,
            '--level-1-bg': `url("${await this.resolveLevel(card, 1)}")`,
            '--level-2-bg': `url("${await this.resolveLevel(card, 2)}")`,
            '--level-3-bg': `url("${await this.resolveLevel(card, 3)}")`,
        };
        return { id: 'levels', style };
    },
};

export default {
    group: 'vars',
    resolve: 'resolveLevels',
    mixin: LevelsMixin
};
