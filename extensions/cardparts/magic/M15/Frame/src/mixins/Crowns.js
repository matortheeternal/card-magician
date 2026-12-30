const CrownMixin = {
    get showCrown() {
        return this.card.crownStyle !== 'disabled';
    },

    get brawlCrownSubfolder() {
        return this.card.hasFaceSymbol?.() ? 'brawl_with_face_symbol' : 'brawl';
    },

    get crownSubfolder() {
        if (this.card.crownStyle === 'brawl')
            return this.brawlCrownSubfolder;
        return this.card.crownStyle;
    },

    get crownFolder() {
        if (this.isExpanded)
            return this.resolveAssetPath('element/crown/borderless');
        return this.resolveAssetPath(`element/crown/${this.crownSubfolder}`);
    },

    get crownSymbolMaskUrl() {
        return this.resolveAssetPath('mask/crown/face_symbol.webp');
    },

    get crownMasks() {
        const masks = [];
        if (this.card.hasFaceSymbol?.())
            masks.push(this.crownSymbolMaskUrl);
        return masks;
    },

    get crownBlendMaskSubfolder() {
        const subfolder = this.crownSubfolder;
        return subfolder.startsWith('brawl') ? 'standard' : subfolder;
    },

    get crownBlendMaskFolder() {
        return this.resolveAssetPath(`mask/crown/${this.crownBlendMaskSubfolder}`);
    },

    get crownColorSplitMaskUrl() {
        return this.colorSplitMaskUrl;
    },

    async resolveCrown(card) {
        if (!this.showCrown) return null;
        const image = this.topElementBlend('crown', this.crownFolder, card, {
            ext: '.webp',
            blendMaskFolder: this.crownBlendMaskFolder,
            colorSplitMask: this.crownColorSplitMaskUrl,
            hasClearVariant: true,
            clearSubfolder: this.crownSubfolder
        });
        const maskedImg = this.applyMasks(image, this.crownMasks);
        return this.background('crown', maskedImg);
    },
};

export default {
    group: 'frame',
    resolve: 'resolveCrown',
    mixin: CrownMixin
};
