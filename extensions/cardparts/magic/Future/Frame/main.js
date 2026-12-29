import FrameModule from '../../M15/Frame/main.js';
import FutureSightFrame from './src/FutureSightFrame.js';
import MysteryBoosterFrame from './src/MysteryBoosterFrame.js';
import makeOptions from './src/options.js';

const INHERITED_OPTIONS = ['hybridStyle', 'hybridBlendStyle', 'borderColor'];

export default class FutureFrameModule extends FrameModule {
    static createOptions() {
        const inherited = super.createOptions()
            .filter(option => INHERITED_OPTIONS.includes(option.id));
        return [...makeOptions(), ...inherited];
    }

    async init(card) {
        await super.init(card);
        card.frames = [FutureSightFrame, MysteryBoosterFrame];
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, [
            'multicolorGradient', 'artifactGradient'
        ], () => this.updateFrame(card));
    }
}
