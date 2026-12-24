const BACKING_LEFT = 318;
const BACKING_WIDTH = 112;
const PINLINE_BLEND_COORDS = [300, 450].map(x => (x - BACKING_LEFT) / BACKING_WIDTH);
export const SECOND_COLOR_COORDS = [-2, 0, -1, 0];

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

    get stampBackingBlendCoords() {
        if (this.isVerticalHybrid) return SECOND_COLOR_COORDS;
        const [start, end] = PINLINE_BLEND_COORDS;
        return [start, 0, end, 0];
    },

    get stampBackingColorSplitMaskUrl() {
        return null;
    },

    async resolveStampBacking(card) {
        if (!card.resolvedStamp?.backing) return null;
        const image = this.coloredBlend(this.stampBackingFolder, card, {
            ext: '.webp',
            hasLandTemplates: this.stampBackingHasLandTemplates,
            blendCoords: this.stampBackingBlendCoords,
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
