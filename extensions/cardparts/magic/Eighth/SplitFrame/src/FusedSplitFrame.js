import SplitFrame from './SplitFrame.js';
import FusedSplitHalf from './FusedSplitHalf.js';
import Fuse from './mixins/Fuse.js';

export default class FusedSplitFrame extends SplitFrame.with(Fuse) {
    static matches(card) {
        return Boolean(card.isFused?.());
    }

    get frameId() {
        return 'fused';
    }

    get halfFrameClass() {
        return FusedSplitHalf;
    }
}
