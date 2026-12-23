const AliasMixin = {
    get aliasSubfolder() {
        return this.card.frame === 'planeshifted'
            ? 'shifted'
            : 'standard';
    },

    get aliasFolder() {
        return this.resolveAssetPath(`element/alias/${this.aliasSubfolder}`);
    },

    async resolveAlias(card) {
        if (!card.alias) return;
        const image = this.coloredBlend(this.aliasFolder, card, {
            ext: '.png',
            hasClearVariant: true
        });
        return this.background('alias', image);
    },
};

export default {
    group: 'frame',
    resolve: 'resolveAlias',
    mixin: AliasMixin
};
