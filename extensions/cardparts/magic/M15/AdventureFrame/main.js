import FrameModule from '../Frame/main.js';
import AdventureFrame from './src/AdventureFrame.js';
import AdventurePreparedFrame from './src/AdventurePreparedFrame.js';
import AdventureFlatFrame from './src/AdventureFlatFrame.js';
import AdventureSpotlightFrame from './src/AdventureSpotlightFrame.js';
import AdventureBorderlessFrame from './src/AdventureBorderlessFrame.js';
import AdventureBorderlessDarkFrame from './src/AdventureBorderlessDarkFrame.js';
import pageOptions from './src/options.js';
import { resolvePageLayout } from './src/pageLayout.js';

const L = localize('module-M15-adventure-frame');
const PAGE_OPTIONS = pageOptions.map(({ id }) => id);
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
        { id: 'normal',     name: L`Standard` },
        { id: 'spotlight',  name: L`Spotlight` },
        { id: 'borderlessDark', name: L`Borderless Dark` },
    ];

    static createOptions() {
        return [...super.createOptions().map(withPrintedChoices), ...pageOptions];
    }

    async init(card) {
        await super.init(card);
        card.frames = [
            AdventureSpotlightFrame,
            AdventureBorderlessDarkFrame,
            AdventureBorderlessFrame,
            AdventurePreparedFrame,
            AdventureFlatFrame,
            AdventureFrame
        ];
    }

    get cardClasses() {
        const barLook = this.activeFrame.barLook;
        return [
            `page-style-${resolvePageLayout(this.card.resolved).pageStyle}`,
            ...(barLook ? [`bars-${barLook}`] : []),
            ...super.cardClasses
        ];
    }

    async updatePages(card) {
        if (!this.activeFrame) return;
        this.pageBackgrounds = await this.activeFrame.buildBackgrounds('pages', card);
        this.requestRender({ render: 'renderPages' });
    }

    updateShowPageOptions(card) {
        card.showPageOptions = card.pageLayout === 'custom';
    }

    updateShowFrameExtras(card) {
        card.showFrameExtras = card.frame !== 'spotlight';
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, 'frame', () => this.updateShowFrameExtras(card));
        watch(card, 'pageLayout', () => this.updateShowPageOptions(card));
        watch(card, PAGE_OPTIONS, () => this.updateFrame(card));
        watch(card.adventure, 'subType', () => this.updateFrame(card));
        watch(card.adventure, 'colorIdentity', () => this.updateFrame(card));
        watch(card, ['colorIdentity', 'activeFrame'],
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
