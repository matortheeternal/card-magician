import { isPointedSymbol, isSymbolOnRight } from '../faceSymbolShape.js';

const BeyondSymbolMixin = {
    get isSymbolOnRight() {
        return isSymbolOnRight(this.card);
    },

    get showNode() {
        return Boolean(this.card.hasFaceSymbol?.());
    },

    get nodeId() {
        return this.isSymbolOnRight ? 'beyond-node-right' : 'beyond-node';
    },

    get nodeSubfolder() {
        if (isPointedSymbol(this.card)) return 'beyond_ringless';
        return this.isSymbolOnRight ? 'beyond_right' : 'beyond';
    },

    get crownSymbolMaskUrl() {
        const side = this.isSymbolOnRight ? 'beyond_right' : 'beyond';
        return this.resolveAssetPath(`mask/crown/${side}_symbol.webp`);
    },
};

export default { mixin: BeyondSymbolMixin };
