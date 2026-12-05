import compactObject from './compactObject.js';
import { createFaceWriter } from './faces/faceWriters.js';

const RARITIES = new Set(['common', 'uncommon', 'rare', 'mythic', 'special']);
const DEFAULT_RARITY = 'common';

export default class DraftmancerCard {
    constructor(card, setCode, imageUrls) {
        this.card = card;
        this.setCode = setCode;
        this.imageUrls = imageUrls;
        this.resolved = card.resolve();
        this.front = createFaceWriter(this.resolved.front);
    }

    get name() {
        return this.front.name || this.card.baseName;
    }

    get collectorNumber() {
        return String(this.card.sequence);
    }

    get reference() {
        return `${this.name} (${this.setCode.toUpperCase()}) ${this.collectorNumber}`;
    }

    get rarity() {
        const rarity = this.card.front.rarity;
        return RARITIES.has(rarity) ? rarity : DEFAULT_RARITY;
    }

    get back() {
        if (!this.resolved.back) return undefined;
        return {
            ...createFaceWriter(this.resolved.back).toJSON(),
            ...compactObject({ image: this.imageUrls.urlFor(this.card, 'back') })
        };
    }

    toJSON() {
        return {
            ...this.front.toJSON(),
            ...this.cardProperties
        };
    }

    get cardProperties() {
        return compactObject({
            name: this.name,
            rarity: this.rarity,
            colors: this.front.colors,
            set: this.setCode,
            collector_number: this.collectorNumber,
            image: this.imageUrls.urlFor(this.card, 'front'),
            back: this.back
        });
    }
}
