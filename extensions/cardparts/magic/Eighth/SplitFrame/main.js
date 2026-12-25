import ClassicSplitFrameModule from '../../Classic/ClassicSplitFrame/main.js';
import EighthFrameModule from '../Frame/main.js';
import SplitFrame from './src/SplitFrame.js';
import FusedSplitFrame from './src/FusedSplitFrame.js';

const SPLIT_OPTIONS = ['hybridStyle', 'hybridBlendStyle', 'borderColor'];

export default class EighthSplitFrameModule extends ClassicSplitFrameModule {
    static createOptions() {
        return EighthFrameModule.createOptions()
            .filter(option => SPLIT_OPTIONS.includes(option.id));
    }

    async init(card) {
        await super.init(card);
        card.frames = [FusedSplitFrame, SplitFrame];
    }

    async buildFrames(card) {
        const [frames, fuseBackgrounds] = await Promise.all([
            super.buildFrames(card),
            this.activeFrame.buildBackgrounds('fuse', card),
        ]);
        return { ...frames, fuseBackgrounds };
    }

    applyFrames(card, frames) {
        super.applyFrames(card, frames);
        this.halfBackgrounds.fuse = frames.fuseBackgrounds;
        this.requestRender({ render: 'renderFuse' });
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, 'fuseText', () => this.updateFrame(card));
    }

    renderFuse() {
        return this.renderHalf('fuse');
    }
}
