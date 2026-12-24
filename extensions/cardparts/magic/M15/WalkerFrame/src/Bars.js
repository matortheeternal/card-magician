import { isPointedSymbol, isSymbolOnRight } from '../../Frame/src/faceSymbolShape.js';

const BarsMixin = {
    get barKey() {
        if (this.card.colorIdentity.isHybrid()) return this.hybridBlendKey;
        return this.card.getCardColorKey();
    },

    get barLook() {
        return this.card.isBackDFC?.() ? 'back' : 'front';
    },

    get nameShape() {
        if (!this.card.hasFaceSymbol?.()) return 'flat';
        if (isSymbolOnRight(this.card)) return 'circle_right';
        return isPointedSymbol(this.card) ? 'eye' : 'circle';
    },

    resolveBar(path) {
        const folder = this.resolveBorderlessPath(path);
        return this.resolveColorKey(folder, this.barKey, { ext: this.frameExt });
    },

    async resolveBars(card) {
        const { barLook, nameShape, frameHeight } = this;
        const lineFolder = this.resolveBorderlessPath(`name line/${nameShape}`);
        const nameLine = this.resolveColored(lineFolder, card, { ext: this.frameExt });
        const typeBar = this.resolveBar(`type/${barLook}/${frameHeight}`);
        const nameBar = this.resolveBar(`name/${barLook}/${nameShape}`);
        return [
            await this.background('type-bar', typeBar),
            await this.background(`name-${nameShape.replace('_', '-')}`, nameLine),
            await this.background('name-bar', nameBar),
        ];
    },
};

export default {
    group: 'frame',
    resolve: 'resolveBars',
    mixin: BarsMixin
};
