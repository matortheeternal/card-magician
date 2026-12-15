import { assignCardIds, normalizeSetCode } from './cardIds.js';
import ImageUrls from './ImageUrls.js';
import TCGArenaCard from './TCGArenaCard.js';

export default class CardsArtifact extends ExportArtifact {
    constructor(config, project = window.activeProject) {
        super();
        this.config = config;
        this.project = project;
    }

    get useAdvancedMana() {
        return this.config.manaMode !== 'numeric';
    }

    get setCode() {
        return normalizeSetCode(this.project.setCode);
    }

    createCards() {
        const imageUrls = new ImageUrls(this.config.baseUrl);
        const ids = assignCardIds(this.project.cards, this.setCode);
        const cards = {};
        for (const card of this.project.cards) {
            const id = ids.get(card);
            const entry = new TCGArenaCard(
                card,
                id,
                this.setCode,
                imageUrls,
                this.useAdvancedMana
            );
            cards[id] = entry.toJSON();
        }
        return cards;
    }

    async toBuffer() {
        return JSON.stringify(this.createCards(), null, 2) + '\n';
    }
}
