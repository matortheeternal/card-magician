import ColorIdentity from '../../domain/ColorIdentity.js';
import { mapCardImageRecords } from './mapCardImageRecords.js';
import { formatImportSummary } from './importSummary.js';

export default class MagicCardImageImporter {
    #game;

    constructor(game) {
        this.#game = game;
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
