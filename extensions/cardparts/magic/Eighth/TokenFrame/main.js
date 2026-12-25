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

    async styles() {
        const left = this.resolveAsset('element/name/left.webp');
        const mid = this.resolveAsset('element/name/mid.webp');
        const right = this.resolveAsset('element/name/right.webp');
        return [`:host {
            --name-plate-left: url('${left}');
            --name-plate-mid: url('${mid}');
            --name-plate-right: url('${right}');
        }`];
    }

    get cardClasses() {
        return [
            `token-${this.activeFrame.frameHeight}`,
            ...super.cardClasses,
        ];
    }
}
