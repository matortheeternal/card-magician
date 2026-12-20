import ColorIdentity from '../../domain/ColorIdentity.js';
import { mapCardImageRecords } from './mapCardImageRecords.js';
import { formatImportSummary } from './importSummary.js';

export const MODEL_FOLDER_CONFIG_KEY = 'mtgrrModelFolder';

export default class MagicCardImageImporter {
    #game;

    constructor(game) {
        this.#game = game;
    }

    getModelFolder() {
        return this.#game.config?.get(MODEL_FOLDER_CONFIG_KEY, '')?.trim() ?? '';
    }

    mapRecords(records) {
        return mapCardImageRecords(records, {
            parseManaCost: cost => this.#game.ManaScribe.ManaCost.parse(cost),
            normalizeColors: face => ColorIdentity.normalizeColorOverride(face)
        });
    }

    buildCard(cardData) {
        const card = new this.#game.Card(cardData);
        this.#finalizeFace(card.front);
        this.#finalizeFace(card.back);
        return card;
    }

    formatSummary(summary) {
        return formatImportSummary(summary);
    }

    #finalizeFace(face) {
        if (!face) return;
        this.#game.addComputedProps(face);
        if (face.adventure) this.#game.addComputedProps(face.adventure);
    }
}
