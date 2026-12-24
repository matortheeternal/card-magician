const HYBRID_BLEND_COORDS = [-0.3, 0, 1.3, 0];

const StampBackingMixin = {
    get stampBackingSubfolder() {
        return this.card.resolvedStamp.backing;
    },

    get stampBackingFolder() {
        return this.resolveAssetPath(`element/stamp/${this.stampBackingSubfolder}`);
    },

    get stampBackingHasLandTemplates() {
        return true;
    },

    get stampBackingColorSplitMaskUrl() {
        return null;
    },

    async resolveStampBacking(card) {
        if (!card.resolvedStamp?.backing) return null;
        const image = this.coloredBlend(this.stampBackingFolder, card, {
            ext: '.webp',
            hasLandTemplates: this.stampBackingHasLandTemplates,
            blendCoords: HYBRID_BLEND_COORDS,
            colorSplitMask: this.stampBackingColorSplitMaskUrl,
            hasClearVariant: true
        });
        const imageUrl = typeof image === 'string' ? image : await image.publish();
        const style = { '--stamp-backing': `url("${imageUrl}")` };
        return { id: 'stamp-backing', style };
    },
};

export default {
    group: 'vars',
    resolve: 'resolveStampBacking',
    mixin: StampBackingMixin
};
