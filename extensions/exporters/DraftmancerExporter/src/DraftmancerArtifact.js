import DraftmancerCard from './DraftmancerCard.js';
import ImageUrls from './ImageUrls.js';
import PackLayout from './PackLayout.js';

const NON_WORD_CHARACTERS = /\W/g;
const DEFAULT_SET_CODE = 'custom';
const LAYOUT_NAME = 'Default';

function jsonSection(header, value) {
    return `[${header}]\n${JSON.stringify(value, null, '\t')}`;
}

export default class DraftmancerArtifact extends ExportArtifact {
    constructor(config) {
        super();
        this.config = config;
        this.project = window.activeProject;
    }

    get setCode() {
        const setCode = String(this.project.setCode ?? '');
        return setCode.replace(NON_WORD_CHARACTERS, '').toLowerCase() || DEFAULT_SET_CODE;
    }

    createLayout() {
        if (!Array.isArray(this.project.pack))
            throw new Error('The active project has no pack configuration.');
        const layout = new PackLayout(this.project.pack, this.project.cards);
        if (!layout.slots.length)
            throw new Error('The pack configuration resolves to no cards.');
        return layout;
    }

    createCards(layout) {
        const imageUrls = new ImageUrls(this.config.baseUrl);
        return new Map(layout.usedCards.map(card => [
            card, new DraftmancerCard(card, this.setCode, imageUrls)
        ]));
    }

    get draftWithReplacement() {
        const value = this.config.withReplacement;
        return value === 'withReplacement' || value === true;
    }

    createSettings(layout) {
        return {
            name: this.project.title || this.project.setCode,
            withReplacement: this.draftWithReplacement,
            layouts: {
                [LAYOUT_NAME]: { weight: 1, slots: layout.slots }
            }
        };
    }

    createDocument() {
        const layout = this.createLayout();
        const cards = this.createCards(layout);
        const referenceOf = card => cards.get(card).reference;
        return [
            jsonSection('Settings', this.createSettings(layout)),
            jsonSection('CustomCards', [...cards.values()]),
            ...layout.sheets.map(sheet => sheet.toText(referenceOf))
        ].join('\n') + '\n';
    }

    async toBuffer() {
        return this.createDocument();
    }
}
