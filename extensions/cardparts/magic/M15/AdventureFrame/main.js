import FrameModule from '../Frame/main.js';
import AdventureFrame from './src/AdventureFrame.js';
import AdventureFlatFrame from './src/AdventureFlatFrame.js';
import AdventureSpotlightFrame from './src/AdventureSpotlightFrame.js';
import AdventureBorderlessFrame from './src/AdventureBorderlessFrame.js';
import AdventureBorderlessDarkFrame from './src/AdventureBorderlessDarkFrame.js';

const L = localize('module-M15-adventure-frame');
const PRINTED_ART_SIZES = ['auto', 'standard', 'borderless', 'puma'];

function withPrintedChoices(option) {
    if (option.id !== 'artSize') return option;
    const options = option.options.filter(
        ({ id }) => PRINTED_ART_SIZES.includes(id)
    );
    return { ...option, options };
}

export default class AdventureFrameModule extends FrameModule {
    static frameOptions = [
        { id: 'normal',     name: L`Adventure` },
        { id: 'spotlight',  name: L`Spotlight Adventure` },
        { id: 'reversed',   name: L`Reversed Adventure` },
        { id: 'borderlessDark', name: L`Borderless Dark` },
    ];

    static createOptions() {
        return [...super.createOptions().map(withPrintedChoices), {
            id: 'pageStyle',
            label: L`Page Style`,
            type: 'select',
            options: [
                { id: 'name_and_type', name: L`Name and Type` },
                { id: 'name_and_type_omen', name: L`Omen Name and Type` },
                { id: 'name_and_type_flat', name: L`Flat Name and Type` },
                { id: 'name', name: L`Name` },
                { id: 'name_omen', name: L`Omen Name` },
                { id: 'name_flat', name: L`Flat Name` },
                { id: 'blank', name: L`Blank` },
            ]
        }];
    }

    async init(card) {
        await super.init(card);
        card.frames = [
            AdventureSpotlightFrame,
            AdventureBorderlessDarkFrame,
            AdventureBorderlessFrame,
            AdventureFlatFrame,
            AdventureFrame
        ];
    }

    get cardClasses() {
        const barLook = this.activeFrame.barLook;
        return [
            `page-style-${this.card.pageStyle}`,
            ...(barLook ? [`bars-${barLook}`] : []),
            ...super.cardClasses
        ];
    }

    async updatePages(card) {
        if (!this.activeFrame) return;
        this.pageBackgrounds = await this.activeFrame.buildBackgrounds('pages', card);
        this.requestRender({ render: 'renderPages' });
    }

    updateShowFrameExtras(card) {
        card.showFrameExtras = card.frame !== 'spotlight';
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, 'frame', () => this.updateShowFrameExtras(card));
        watch(card, 'pageStyle', () => this.updateFrame(card));
        watch(card.adventure, 'colorIdentity', () => this.updateFrame(card));
        watch(card, ['colorIdentity', 'pageStyle', 'activeFrame'],
              () => this.updatePages(card)
        );
        watch(card.adventure, 'colorIdentity', () => this.updatePages(card));
    }

    renderPages() {
        if (!this.pageBackgrounds) return;
        return this.pageBackgrounds.map(bg => (
            `<div class="bg ${bg.id}" style="${this.objectToStyle(bg.style)}"></div>`
        )).join('\n');
    }
}
