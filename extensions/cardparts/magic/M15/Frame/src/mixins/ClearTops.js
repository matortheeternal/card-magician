import isNotched from '../isNotched.js';

const ClearTopsMixin = {
    get clearTopsFrameSubfolder() {
        if (this.card.isBackDFC?.()) return 'back';
        return isNotched(this.card) ? 'notched' : 'standard';
    },

    get clearTopsFrameUrl() {
        return this.resolveAssetPath(`frame/${this.clearTopsFrameSubfolder}/x.webp`);
    },

    get clearTopsMaskUrl() {
        return this.resolveAssetPath('mask/frame/clear_tops_inv.webp');
    },

    async resolveClearTops() {
        if (!this.isClearTops) return null;
        const maskedImg = this.ctx.maskImage(
            this.clearTopsFrameUrl,
            this.clearTopsMaskUrl
        );
        return this.background('clear-tops', maskedImg);
    },
};

export default {
    group: 'frame',
    resolve: 'resolveClearTops',
    mixin: ClearTopsMixin
};
