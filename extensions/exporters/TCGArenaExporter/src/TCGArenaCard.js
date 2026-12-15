import { createFaceWriter } from './faces/faceWriters.js';

const RARITIES = new Set(['common', 'uncommon', 'rare', 'mythic', 'special']);
const DEFAULT_RARITY = 'common';
const BASIC_LAND_LIMIT = 9999;

export default class TCGArenaCard {
    constructor(card, id, setCode, imageUrls, useAdvancedMana) {
        this.card = card;
        this.id = id;
        this.setCode = setCode;
        this.imageUrls = imageUrls;
        this.useAdvancedMana = useAdvancedMana;
        this.resolved = card.resolve();
        this.front = createFaceWriter(this.resolved.front);
        this.back = this.resolved.back
            ? createFaceWriter(this.resolved.back)
            : null;
    }

    get name() {
        return this.front.name || this.card.baseName;
    }

    get rarity() {
        const rarity = String(this.card.front?.rarity ?? '').toLowerCase();
        return RARITIES.has(rarity) ? rarity : DEFAULT_RARITY;
    }

    get colors() {
        return this.front.colors.length ? this.front.colors : ['Colorless'];
    }

    get legality() {
        if (this.front.isToken) return null;
        const value = this.front.isBasicLand ? BASIC_LAND_LIMIT : true;
        return { CONSTRUCTED: value, LIMITED: value };
    }

    get faces() {
        const frontFace = this.front.toFaceJSON(
            this.imageUrls.urlFor(this.card, 'front'),
            this.useAdvancedMana
        );
        if (!frontFace.name) frontFace.name = this.name;
        const result = { front: frontFace };
        if (this.back) {
            result.back = this.back.toFaceJSON(
                this.imageUrls.urlFor(this.card, 'back'),
                this.useAdvancedMana
            );
        }
        return result;
    }

    toJSON() {
        const entry = {
            id: this.id,
            name: this.name,
            type: this.front.primaryType,
            cost: this.front.manaValue,
            color: this.colors,
            rarity: this.rarity,
            set: this.setCode.toUpperCase(),
            face: this.faces
        };
        if (this.front.subtypes.length) entry.subtype = this.front.subtypes;
        if (this.card.tags?.length) entry.tags = [...this.card.tags];
        if (this.front.isToken) entry.isToken = true;
        if (this.front.isHorizontal) entry.isHorizontal = true;
        if (this.legality) entry._legal = this.legality;
        return entry;
    }
}
