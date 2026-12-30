import FrameModule from '../Frame/main.js';
import ClearTokenFrame from './src/ClearTokenFrame.js';
import TokenFrame from './src/TokenFrame.js';
import makeLookOptions from './src/lookOptions.js';

const L = localize('module-M15-token-frame');

export default class TokenFrameModule extends FrameModule {
    static allowedOptions = [
        'crownStyle', 'vehicleStyle',
        'hybridStyle', 'hybridBlendStyle', 'borderColor'
    ];

    static createOptions() {
        return super.createOptions().filter(opt => {
            return this.allowedOptions.includes(opt.id);
        }).concat([{
            id: 'otherFrameOptions',
            type: 'checkboxlist',
            label: L`Extra options`,
            options: [
                { id: 'tall', label: L`Tall text box` },
                { id: 'hideSymbol', label: L`Hide Set Symbol` },
            ],
            default: { tall: false }
        }]).concat(this.createLookOptions());
    }

    static createLookOptions() {
        return makeLookOptions();
    }

    async init(card) {
        await super.init(card);
        card.isTall = () => card.otherFrameOptions?.tall;

        card.frames = [ClearTokenFrame, TokenFrame];
    }

    get cardClasses() {
        return [
            `token-${this.activeFrame.frameHeight}`,
            ...(this.card.otherFrameOptions.hideSymbol
                ? ['hide-rarity']
                : []),
            ...super.cardClasses
        ];
    }
}
