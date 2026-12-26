import EighthLandFrame from './EighthLandFrame.js';
import Border from '../../../M15/Frame/src/mixins/Border.js';

export default class UnhingedFrame extends EighthLandFrame {
    static matches(card) {
        return card.frame === 'unhinged';
    }

    get artDimensions() {
        return { width: 322, height: 442 };
    }

    get landStyle() {
        return 'unhinged';
    }

    get mixins() {
        const others = super.mixins.filter(mixin => mixin !== Border);
        return [Border, ...others];
    }
}
