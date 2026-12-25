import FrameModule from '../../M15/Frame/main.js';
import StandardTokenFrame from './src/StandardTokenFrame.js';
import ClearTokenFrame from './src/ClearTokenFrame.js';
import makeOptions from './src/options.js';

const INHERITED_OPTIONS = ['hybridStyle', 'hybridBlendStyle', 'borderColor'];

export default class EighthTokenFrameModule extends FrameModule {
    static createOptions() {
        const inherited = super.createOptions()
            .filter(option => INHERITED_OPTIONS.includes(option.id));
        return [...makeOptions(), ...inherited];
    }

    async init(card) {
        await super.init(card);
        card.frames = [ClearTokenFrame, StandardTokenFrame];
    }

    get cardClasses() {
        return [
            `token-${this.activeFrame.frameHeight}`,
            ...super.cardClasses,
        ];
    }
}
