const HYBRID_BLEND_COORDS = [-0.3, 0, 1.3, 0];

const StampBackingMixin = {
    get stampBackingSubfolder() {
        const shape = this.card.resolvedStamp.backing;
        return this.card.frame === 'planeshifted' ? `${shape}/shifted` : shape;
    },

    get stampBackingFolder() {
        return this.resolveAssetPath(`element/stamp/${this.stampBackingSubfolder}`);
    },

    async resolveStampBacking(card) {
        if (!card.resolvedStamp?.backing) return null;
        const image = this.coloredBlend(this.stampBackingFolder, card, {
            ext: '.webp',
            hasLandTemplates: true,
            blendCoords: HYBRID_BLEND_COORDS,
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
