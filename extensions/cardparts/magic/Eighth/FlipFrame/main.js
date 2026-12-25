import ClassicSplitFrameModule from '../../Classic/ClassicSplitFrame/main.js';
import inheritColor from '../../M15/FlipFrame/src/inheritColor.js';
import EighthFrameModule from '../Frame/main.js';
import FlipFrame from './src/FlipFrame.js';

const FLIP_OPTIONS = ['hybridStyle', 'hybridBlendStyle', 'borderColor'];

export default class EighthFlipFrameModule extends ClassicSplitFrameModule {
    static createOptions() {
        return EighthFrameModule.createOptions()
            .filter(option => FLIP_OPTIONS.includes(option.id));
    }

    async init(card) {
        await super.init(card);
        card.canRotate = false;
        card.frames = [FlipFrame];
    }

    updateLowerColor({ top, bottom }) {
        inheritColor(top.colorIdentity, bottom.colorIdentity);
        changed(bottom, 'colorIdentity');
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card.top, 'colorIdentity', () => this.updateLowerColor(card));
    }
}
