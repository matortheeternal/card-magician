import { reconcileCardTags } from './domain/cardTagInheritance.js';
import { collectMap } from './ui/listView/faceValues.js';
import { getCardFaces, getCardModels } from './domain/cardModels.js';
import ColorIdentity from './domain/ColorIdentity.js';

const INDICATOR_COLOR_COUNTS = [1, 2];

function artFileDefinitions(key, options) {
    const art = new CardImageFileDefinition(key, options);
    return [art, new PopmaskFileDefinition(art)];
}

const cardFacts = {
    keywords: card => card.keywords ?? [],
    producedMana: card => activeGame.oracleAssistance.cardProducedMana(card),
    isFrenchVanilla: card => activeGame.oracleAssistance.cardIsFrenchVanilla(card)
};

const faceFacts = {
    colors: data => ColorIdentity.fromCardFace(data).colors,
    commanderColors: data => ColorIdentity.commanderColors(data),
    hasColorIndicator: data => INDICATOR_COLOR_COUNTS.includes(
        ColorIdentity.fromCardFace(data).indicatorColors.length
    ),
    border: (data, face) => activeGame.borderColors.searchName(face.borderColor)
};

function dropDerivedColors(card) {
    for (const model of getCardModels(card)) delete model.colors;
}

// we extend window.CardMagicianCard so the IDE does not get confused
// with the class of the same name from sigil-sifter
export default class MagicCard extends window.CardMagicianCard {
    #keywords = null;
    #keywordProject = null;

    constructor({ keywords, ...data } = {}) {
        super({
            front: {},
            notes: '',
            tags: [],
            ...data
        });
        const { tags, inheritedTags } = reconcileCardTags(this);
        this.tags = tags;
        if (inheritedTags.length || Object.hasOwn(this, 'inheritedTags'))
            this.inheritedTags = inheritedTags;
        dropDerivedColors(this);
    }

    get fileDefinitions() {
        return [
            ...super.fileDefinitions,
            ...artFileDefinitions('front.artImage'),
            ...artFileDefinitions('back.artImage', { suffix: ' - Back' }),
            ...artFileDefinitions('front.top.artImage', { suffix: ' - Top' }),
            ...artFileDefinitions('front.bottom.artImage', { suffix: ' - Bottom' }),
        ];
    }

    get keywords() {
        return this.#keywords;
    }

    updateKeywords(project) {
        this.#keywordProject = null;
        try {
            this.#keywords = activeGame.oracleAssistance.cardKeywords(this, project);
        } catch (error) {
            console.error('Could not index keywords for', this.baseName, error);
            this.#keywords = [];
        }
    }

    deferKeywords(project) {
        this.#keywords = null;
        this.#keywordProject = project;
    }

    ensureKeywords() {
        if (this.#keywords || !this.#keywordProject) return;
        this.updateKeywords(this.#keywordProject);
    }

    static get cardFacts() {
        return cardFacts;
    }

    static get faceFacts() {
        return faceFacts;
    }

    faceModel(data, key, parent, fields) {
        const model = super.faceModel(data, key, parent, fields);
        model.colorIdentity = ColorIdentity.fromCardFace(data);
        model.getCardColorKey = () => model.colorIdentity.colorKey(model);
        return model;
    }

    async saveData() {
        this.updateKeywords(window.activeProject);
        await super.saveData();
    }

    get name() {
        return collectMap(this, f => f.name, ' + ') || 'blank';
    }

    get faces() {
        return getCardFaces(this);
    }
}
