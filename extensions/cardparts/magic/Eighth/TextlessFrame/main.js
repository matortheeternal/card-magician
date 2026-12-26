import FrameModule from '../../M15/Frame/main.js';
import TextlessFrame from './src/TextlessFrame.js';

const INHERITED_OPTIONS = ['hybridStyle', 'hybridBlendStyle', 'borderColor'];

export default class EighthTextlessFrameModule extends FrameModule {
    static createOptions() {
        return super.createOptions()
            .filter(option => INHERITED_OPTIONS.includes(option.id));
    }

    async init(card) {
        await super.init(card);
        card.frames = [TextlessFrame];
    }
}
