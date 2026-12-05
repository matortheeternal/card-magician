import { reconcileCardTags } from './domain/cardTagInheritance.js';
import { collectMap } from './ui/listView/columns.js';
import { getCardFaces, getCardModels } from './domain/cardModels.js';
import ColorIdentity from './domain/ColorIdentity.js';

const INDICATOR_COLOR_COUNTS = [1, 2];

function dropDerivedColors(card) {
    for (const model of getCardModels(card)) delete model.colors;
}

function lowercaseKeywords(card) {
    if (!card.keywords) return;
    card.keywords = card.keywords.map(keyword => keyword.toLowerCase());
}

// we extend window.CardMagicianCard so the IDE does not get confused
// with the class of the same name from sigil-sifter
export default class MagicCard extends window.CardMagicianCard {
    #keywordProject;

    constructor(data = {}) {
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
        lowercaseKeywords(this);
        dropDerivedColors(this);
    }

    get fileDefinitions() {
        return [
            ...super.fileDefinitions,
            new CardImageFileDefinition('front.artImage'),
            new CardImageFileDefinition('back.artImage', {
                suffix: ' - Back'
            }),
            new CardImageFileDefinition('front.top.artImage', {
                suffix: ' - Top'
            }),
            new CardImageFileDefinition('front.bottom.artImage', {
                suffix: ' - Bottom'
            }),
        ];
    }

    updateKeywords(project) {
        this.keywords = activeGame.oracleAssistance.cardKeywords(this, project);
        this.#keywordProject = null;
    }

    deferKeywords(project) {
        delete this.keywords;
        this.#keywordProject = project;
    }

    ensureKeywords() {
        if (this.keywords || !this.#keywordProject) return;
        this.updateKeywords(this.#keywordProject);
    }

    resolve() {
        const { oracleAssistance } = activeGame;
        return {
            ...super.resolve(),
            producedMana: oracleAssistance.cardProducedMana(this),
            isFrenchVanilla: oracleAssistance.cardIsFrenchVanilla(this)
        };
    }

    faceModel(data, key, parent, fields) {
        const model = super.faceModel(data, key, parent, fields);
        model.colorIdentity = ColorIdentity.fromCardFace(data);
        model.getCardColorKey = () => model.colorIdentity.colorKey(model);
        return model;
    }

    faceFacts(model, data) {
        const indicatorCount = model.colorIdentity.indicatorColors.length;
        return {
            colors: model.colorIdentity.colors,
            commanderColors: ColorIdentity.commanderColors(data),
            border: activeGame.borderColors.searchName(model.borderColor),
            hasColorIndicator: INDICATOR_COLOR_COUNTS.includes(indicatorCount)
        };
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
