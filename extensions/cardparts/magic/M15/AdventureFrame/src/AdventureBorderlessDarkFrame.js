import BorderlessDarkFrame from '../../Frame/src/BorderlessDarkFrame.js';
import Border from '../../Frame/src/mixins/Border.js';
import { pageTabs } from './pageLayout.js';

const DIVIDERS = { group: 'frame', resolve: 'resolveDividers' };
const STAMP_LINE = { group: 'frame', resolve: 'resolveStampLine' };

export default class AdventureBorderlessDarkFrame extends BorderlessDarkFrame {
    static matches(card) {
        return card.frame === 'borderlessDark';
    }

    get mixins() {
        return [
            ...super.mixins.filter(mixin => mixin !== Border),
            DIVIDERS,
            STAMP_LINE
        ];
    }

    get artSizes() {
        return { borderless: { width: 375, height: 523 } };
    }

    get isNotched() {
        return false;
    }

    resolveBorderlessPath(path) {
        return new URL(`../assets/borderless/${path}`, import.meta.url).pathname;
    }

    resolveDividers() {
        const path = `dividers/${pageTabs(this.card)}.webp`;
        return this.background('dividers', this.resolveBorderlessPath(path));
    }

    resolveStampLine() {
        if (!this.stampShape) return null;
        const path = `stamp line/${this.stampShape}.webp`;
        return this.background('stamp-line', this.resolveBorderlessPath(path));
    }
}
