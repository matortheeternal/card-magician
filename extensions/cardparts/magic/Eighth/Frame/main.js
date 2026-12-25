import FrameModule from '../../M15/Frame/main.js';
import StandardFrame from './src/StandardFrame.js';
import ClearFrame from './src/ClearFrame.js';
import PlaneshiftedFrame from './src/PlaneshiftedFrame.js';
import PromoFrame from './src/PromoFrame.js';
import DKAFrame from './src/DKAFrame.js';
import makeOptions from './src/options.js';

const INHERITED_OPTIONS = ['hybridStyle', 'hybridBlendStyle', 'borderColor'];

export default class EighthFrameModule extends FrameModule {
    static createOptions() {
        const inherited = super.createOptions()
            .filter(option => INHERITED_OPTIONS.includes(option.id));
        return [...makeOptions(), ...inherited];
    }

    async init(card) {
        await super.init(card);
        card.frames = [
            ClearFrame,
            PlaneshiftedFrame,
            PromoFrame,
            DKAFrame,
            StandardFrame,
        ];
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, 'tombstone', () => this.updateFrame(card));
    }

    get cardClasses() {
        return this.activeFrame.hasRing
            ? ['frame-ring', ...super.cardClasses]
            : super.cardClasses;
    }
}
