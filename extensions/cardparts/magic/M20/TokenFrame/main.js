import M20TokenFrame from './src/M20TokenFrame.js';
import TokenFrameModule from '../../M15/TokenFrame/main.js';

export default class M20TokenFrameModule extends TokenFrameModule {
    static allowedOptions = [
        ...TokenFrameModule.allowedOptions,
        'snowStyle',
        'nyxStyle'
    ];

    static createLookOptions() {
        return [];
    }

    async init(card) {
        await super.init(card, false);
        card.frames = [M20TokenFrame];
    }

    get cardClasses() {
        return [
            `token-${this.activeFrame.frameHeight}`,
            ...(this.card.getCardColorKey() === 'w'
                ? ['inverted-name']
                : []),
            ...(this.card.otherFrameOptions.hideSymbol
                ? ['hide-rarity']
                : []),
            ...super.cardClasses
        ];
    }
}
