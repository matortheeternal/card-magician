import FrameModule from '../../M15/Frame/main.js';
import ZendikarFrame from './src/ZendikarFrame.js';
import UnhingedFrame from './src/UnhingedFrame.js';
import makeOptions from './src/options.js';

const INHERITED_OPTIONS = ['hybridStyle', 'hybridBlendStyle', 'borderColor'];

export default class EighthLandFrameModule extends FrameModule {
    static createOptions() {
        const inherited = super.createOptions()
            .filter(option => INHERITED_OPTIONS.includes(option.id));
        return [...makeOptions(), ...inherited];
    }

    async init(card) {
        await super.init(card);
        card.frames = [UnhingedFrame, ZendikarFrame];
    }
}
