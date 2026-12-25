import SplitFrameModule from '../SplitFrame/main.js';
import FlipFrame from './src/FlipFrame.js';
import inheritColor from './src/inheritColor.js';

export default class FlipFrameModule extends SplitFrameModule {
    async init(card) {
        card.frames = [FlipFrame];
    }

    updateLowerColor({ top, bottom }) {
        inheritColor(top.colorIdentity, bottom.colorIdentity);
        changed(bottom, 'colorIdentity');
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card.top, 'colorIdentity', () => this.updateLowerColor(card));
        watch(card.top, 'superType', () => this.updateTopFrame(card));
        watch(card.bottom, 'superType', () => this.updateBottomFrame(card));
    }
}
