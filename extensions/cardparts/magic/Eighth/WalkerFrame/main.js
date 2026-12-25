import WalkerFrameModule from '../../M15/WalkerFrame/main.js';
import FrameModule from '../../M15/Frame/main.js';
import autoOption from '../../M15/Frame/src/autoOption.js';
import WalkerFrame from './src/WalkerFrame.js';
import BlackPromoFrame from './src/BlackPromoFrame.js';

const L = localize('module-eighth-walker-frame');

const PLANTIN_METRICS = {
    ascentOverride: '76.1%',
    descentOverride: '23.8%',
    lineGapOverride: '15%'
};

const INHERITED_OPTIONS = ['hybridStyle', 'hybridBlendStyle', 'borderColor'];

export default class EighthWalkerFrameModule extends WalkerFrameModule {
    static createOptions() {
        const inherited = FrameModule.createOptions()
            .filter(option => INHERITED_OPTIONS.includes(option.id));
        return [{
            id: 'frame',
            type: 'select',
            label: L`Frame`,
            options: [
                autoOption(() => 'standard'),
                { id: 'standard', name: L`Standard` },
                { id: 'blackPromo', name: L`Black Promo` },
            ]
        }, {
            id: 'otherFrameOptions',
            type: 'checkboxlist',
            label: L`Extra options`,
            options: [
                { id: 'tall', label: L`Tall text box` },
            ],
            default: { tall: false }
        }, ...inherited];
    }

    async init(card) {
        await super.init(card);
        await this.loadFont('MPlantin-Bold', 'mplantin-bold.ttf', PLANTIN_METRICS);
        card.frames = [BlackPromoFrame, WalkerFrame];
    }

    get cardClasses() {
        return this.activeFrame.hasRing
            ? ['frame-ring', ...super.cardClasses]
            : super.cardClasses;
    }
}
