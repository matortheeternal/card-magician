const SEAM = [0.48, 0, 0.51, 0];

const FuseMixin = {
    async resolveFuse(card) {
        const image = this.ctx.linearBlend(
            this.createHalf(card.bottom).fuseImage,
            this.createHalf(card.top).fuseImage,
            ...SEAM
        );
        return this.background('fuse', image);
    },
};

export default {
    group: 'fuse',
    resolve: 'resolveFuse',
    mixin: FuseMixin
};
