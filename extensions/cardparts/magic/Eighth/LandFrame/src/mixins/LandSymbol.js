const SYMBOLS = ['w', 'u', 'b', 'r', 'g', 'c'];

const LandSymbolMixin = {
    async resolveLandSymbol(card) {
        const color = card.getCardColorKey();
        if (!SYMBOLS.includes(color)) return null;
        const image = this.resolveLandAssetPath(`symbols/${color}.webp`);
        return this.background('land-symbol', image);
    },
};

export default {
    group: 'frame',
    resolve: 'resolveLandSymbol',
    mixin: LandSymbolMixin
};
