import FrameModule from '../Frame/main.js';
import AttractionFrame from './src/AttractionFrame.js';

export default class AttractionFrameModule extends FrameModule {
    static createOptions() {
        return super.createOptions().filter(option => option.id === 'borderColor');
    }

    async init(card) {
        await super.init(card);
        card.frames = [AttractionFrame];
    }
}
