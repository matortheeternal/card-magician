const STAMP_SHAPES = new Set(['round', 'triangle']);

const EtchedLookMixin = {
    get frameId() {
        return 'etched';
    },

    get footerOverBorder() {
        return true;
    },

    get stampShape() {
        const shape = this.card.resolvedStamp?.backing;
        return STAMP_SHAPES.has(shape) ? shape : 'standard';
    },
};

export default { mixin: EtchedLookMixin };
