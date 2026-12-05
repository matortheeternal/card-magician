import { reconcileCardTags } from './domain/cardTagInheritance.js';
import { collectMap } from './ui/listView/columns.js';
import { getCardFaces } from './domain/cardModels.js';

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
