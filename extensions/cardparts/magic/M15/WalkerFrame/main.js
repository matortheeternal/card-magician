import FrameModule from '../Frame/main.js';
import autoOption from '../Frame/src/autoOption.js';
import isNotched from '../Frame/src/isNotched.js';
import WalkerFrame from './src/WalkerFrame.js';
import BorderlessWalkerFrame from './src/BorderlessWalkerFrame.js';
import DarkWalkerFrame from './src/DarkWalkerFrame.js';
import EtchedWalkerFrame from './src/EtchedWalkerFrame.js';

const L = localize('module-M15-walker-frame');

export default class WalkerFrameModule extends FrameModule {
    static createOptions() {
        const borderColor = super.createOptions().find(({ id }) => id === 'borderColor');
        return [{
            id: 'frame',
            type: 'select',
            label: L`Frame`,
            options: [
                autoOption(() => 'standard'),
                { id: 'dark', name: L`Dark` },
                { id: 'etched', name: L`Etched` },
            ]
        }, {
            id: 'artSize',
            type: 'select',
            label: L`Art Size`,
            options: [
                autoOption(card => (card.frame === 'dark' ? 'borderless' : 'normal')),
                { id: 'normal', name: L`Normal` },
                { id: 'borderless', name: L`Borderless` },
            ]
        }, {
            id: 'otherFrameOptions',
            type: 'checkboxlist',
            label: L`Extra options`,
            options: [
                { id: 'tall', label: L`Tall text box` },
            ],
            default: { tall: false }
        }, borderColor];
    }

    async init(card) {
        await super.init(card);
        card.isTall = () => card.otherFrameOptions?.tall;
        card.frames = [
            EtchedWalkerFrame,
            DarkWalkerFrame,
            BorderlessWalkerFrame,
            WalkerFrame,
        ];
    }

    get cardClasses() {
        return [
            `walker-${this.activeFrame.frameHeight}`,
            isNotched(this.card) && 'walker-notched',
            ...super.cardClasses
        ].filter(Boolean);
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, 'abilityRects', () => this.updateFrame(card));
    }
}
