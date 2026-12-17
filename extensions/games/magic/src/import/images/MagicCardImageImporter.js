import { readMagicCard } from './magicPipeline.js';
import { formatImportSummary, mapMtgrrRecords } from './mapMtgrrRecords.js';

export const DEFAULT_MTGRR_FOLDER = '~/git/mtgrr';
export const MTGRR_FOLDER_CONFIG_KEY = 'mtgrrFolder';

function finalizeFace(game, face) {
    if (!face) return;
    game.addComputedProps(face);
    if (face.adventure) game.addComputedProps(face.adventure);
}

export default class MagicCardImageImporter {
    #game;

    constructor(game) {
        this.#game = game;
    }

    getModelFolder() {
        const configured = this.#game.config?.get(MTGRR_FOLDER_CONFIG_KEY, '');
        return configured?.trim() || DEFAULT_MTGRR_FOLDER;
    }

    readCard(engine, imagePath) {
        return readMagicCard(engine, imagePath);
    }

    mapRecords(records) {
        const parseManaCost = cost => this.#game.ManaScribe.ManaCost.parse(cost);
        return mapMtgrrRecords(records, { parseManaCost });
    }

    buildCard(cardData) {
        const card = new this.#game.Card(cardData);
        finalizeFace(this.#game, card.front);
        finalizeFace(this.#game, card.back);
        return card;
    }

    formatSummary(summary) {
        return formatImportSummary(summary);
    }
}
