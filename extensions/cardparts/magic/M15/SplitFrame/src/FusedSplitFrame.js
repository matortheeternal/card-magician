import SplitFrame from './SplitFrame.js';
import TopFuse from './mixins/TopFuse.js';
import BottomFuse from './mixins/BottomFuse.js';

const SEAM_BLEND = 0.058;

export default class FusedSplitFrame extends SplitFrame.with(TopFuse, BottomFuse) {
    static matches(card) {
        return Boolean(card.isFused?.());
    }

    get cardClasses() {
        return ['fused'];
    }

    fuseImage(side, subcard) {
        const half = this.forSubcard(subcard);
        const folder = this.resolveSplitAssetPath(`fuse/${side}`);
        return half.resolveColored(folder, half.card, { ext: '.png' });
    }

    resolveHalfFuse(side, card, seam) {
        const image = this.ctx.linearBlend(
            this.fuseImage(side, card.bottom),
            this.fuseImage(side, card.top),
            seam - SEAM_BLEND, 0, seam + SEAM_BLEND, 0
        );
        return this.background(`${side}-fuse`, image);
    }
}
