import FrameModule from '../Frame/main.js';
import autoOption from '../Frame/src/autoOption.js';
import BorderlessSagaCreatureFrame from './src/BorderlessSagaCreatureFrame.js';
import SagaCreatureFrame from './src/SagaCreatureFrame.js';
import UniversesBeyondSagaBackFrame from './src/UniversesBeyondSagaBackFrame.js';

const L = localize('module-M15-saga-creature-frame');

export default class SagaCreatureFrameModule extends FrameModule {
    static createOptions() {
        const parentOptionIds = ['crownStyle', 'ubStyle'];
        return [
            {
                id: 'artSize',
                type: 'select',
                label: L`Art Size`,
                options: [
                    autoOption(() => 'normal'),
                    { id: 'normal',     name: L`Normal` },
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
        card.frames = [
            BorderlessSagaCreatureFrame,
            UniversesBeyondSagaBackFrame,
            SagaCreatureFrame
        ];
    }
}
