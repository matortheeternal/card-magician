import { wrapStockAbilityWordEmphasis } from '../../abilityWordEmphasis.js';

const TYPE_LINE = /^(.*?)(?:\s+—\s+(.*))?$/;

function definedFields(fields) {
    return Object.fromEntries(Object.entries(fields)
        .filter(([, value]) => value !== undefined && value !== null));
}

function colorOverride(source) {
    if (source.mana_cost || !source.color_indicator?.length) return undefined;
    return source.color_indicator.join('').toLowerCase();
}

export default class ScryfallLayout {
    static matches() {
        return false;
    }

    constructor(card) {
        this.card = card;
    }

    get faces() {
        return this.card.card_faces;
    }

    face(source) {
        const [, superType, subType] = TYPE_LINE.exec(source.type_line ?? '');
        return definedFields({
            name: source.name,
            manaCost: source.mana_cost ?? '',
            superType,
            subType: subType ?? '',
            rulesText: wrapStockAbilityWordEmphasis(source.oracle_text ?? ''),
            power: source.power,
            toughness: source.toughness,
            loyalty: source.loyalty,
            colorOverride: colorOverride(source),
            rarity: this.card.rarity
        });
    }

    cardData() {
        return { front: this.face(this.card) };
    }
}
