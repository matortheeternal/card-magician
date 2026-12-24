import FrameModule from '../Frame/main.js';
import autoOption from '../Frame/src/autoOption.js';
import BorderlessSagaFrame from './src/BorderlessSagaFrame.js';
import SagaFrame from './src/SagaFrame.js';

const L = localize('module-M15-saga-frame');

export default class SagaFrameModule extends FrameModule {
    static createOptions() {
        const parentOptionIds = [
            'crownStyle', 'nyxStyle', 'pathStyle', 'snowStyle', 'vehicleStyle',
            'ubStyle', 'hybridStyle', 'hybridBlendStyle'
        ];
        return [
            {
                id: 'artSize',
                type: 'select',
                label: L`Art Size`,
                options: [
                    autoOption(() => 'normal'),
                    { id: 'normal',     name: L`Normal` },
                    { id: 'reduced',    name: L`Reduced` },
                    { id: 'borderless', name: L`Borderless` },
                ]
            },
            ...super.createOptions().filter(
                opt => parentOptionIds.includes(opt.id)
            ),
        ];
    }

    async init(card) {
        await super.init(card);
        card.frames = [BorderlessSagaFrame, SagaFrame];
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, ['showNotchPT'], () => this.updateFrame(card));
    }
}
