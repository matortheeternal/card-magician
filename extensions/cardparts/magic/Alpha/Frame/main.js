import FrameModule from '../../M15/Frame/main.js';
import AlphaFrame from './src/AlphaFrame.js';
import FourthEditionFrame from './src/FourthEditionFrame.js';
import makeOptions from './src/options.js';

const INHERITED_OPTIONS = ['hybridStyle', 'borderColor'];

export default class AlphaFrameModule extends FrameModule {
    static createOptions() {
        const inherited = super.createOptions()
            .filter(option => INHERITED_OPTIONS.includes(option.id));
        return [...makeOptions(), ...inherited];
    }

    async init(card) {
        await super.init(card);
        card.frames = [FourthEditionFrame, AlphaFrame];
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, [
            'landColoring', 'dualLandBlend', 'multicolorGradient', 'artifactGradient'
        ], () => this.updateFrame(card));
    }
}
