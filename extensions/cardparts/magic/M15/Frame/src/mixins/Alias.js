const AliasMixin = {
    get aliasSubfolder() {
        return 'standard';
    },

    get aliasFolder() {
        return this.resolveAssetPath(`element/alias/${this.aliasSubfolder}`);
    },

    async resolveAlias(card) {
        if (!card.alias) return;
        const image = this.isClearTops
            ? this.resolveAssetPath('element/alias/standard/x.webp')
            : this.coloredBlend(this.aliasFolder, card, {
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
