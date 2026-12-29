import FrameModule from '../Frame/main.js';
import ArchenemyFrame from './src/ArchenemyFrame.js';
import NicolBolasFrame from './src/NicolBolasFrame.js';
import DuskmournFrame from './src/DuskmournFrame.js';
import makeOptions from './src/options.js';

const INHERITED_OPTIONS = ['borderColor'];

export default class SchemeFrameModule extends FrameModule {
    static createOptions() {
        const inherited = super.createOptions()
            .filter(option => INHERITED_OPTIONS.includes(option.id));
        return [...makeOptions(), ...inherited];
    }

    async init(card) {
        await super.init(card);
        card.frames = [ArchenemyFrame, NicolBolasFrame, DuskmournFrame];
    }

    get cardClasses() {
        return this.backgrounds.map(bg => `frame-${bg.id}`);
    }
}
