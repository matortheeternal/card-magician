import { advancedCostOf, manaValueOf, producedManaOf } from '../manaFormat.js';

const WHITESPACE = /\s+/;
const COLOR_ORDER = ['W', 'U', 'B', 'R', 'G'];
const PRIMARY_TYPE_PRIORITY = [
    'Land',
    'Creature',
    'Planeswalker',
    'Battle',
    'Artifact',
    'Enchantment',
    'Instant',
    'Sorcery',
    'Emblem',
    'Conspiracy',
    'Plane',
    'Phenomenon',
    'Scheme',
    'Dungeon',
    'Vanguard'
];
const PRIMARY_TYPE_PATTERNS = PRIMARY_TYPE_PRIORITY.map(type => ({
    type,
    pattern: new RegExp(`\\b${type}\\b`, 'i')
}));
const TOKEN_PATTERN = /\b(?:token|emblem)\b/i;
const BASIC_LAND_PATTERN = /\bbasic\b.*\bland\b/i;
const HORIZONTAL_PATTERN = /\b(?:battle|plane|phenomenon)\b/i;
const DEFAULT_TYPE = 'Other';

function trimText(value) {
    return String(value ?? '').trim();
}

function subtypesOf(model) {
    return trimText(model?.subType).split(WHITESPACE).filter(Boolean);
}

function colorCharsOf(model) {
    return (model?.colors ?? []).map(color => String(color.char).toUpperCase());
}

function primaryTypeOf(superType) {
    const text = trimText(superType);
    const match = PRIMARY_TYPE_PATTERNS.find(({ pattern }) => pattern.test(text));
    return match ? match.type : DEFAULT_TYPE;
}

export default class FaceWriter {
    static matches() {
        return false;
    }

    constructor(face) {
        this.face = face;
    }

    get parts() {
        return [this.face];
    }

    joinParts(read, separator = ' // ') {
        return this.parts.map(read).map(trimText).filter(Boolean).join(separator);
    }

    get name() {
        return this.joinParts(part => part.name);
    }

    get fullSuperType() {
        return this.joinParts(part => part.superType);
    }

    get primaryType() {
        return primaryTypeOf(this.fullSuperType);
    }

    get subtypes() {
        return [...new Set(this.parts.flatMap(subtypesOf))];
    }

    get colors() {
        const chars = new Set([this.face, ...this.parts].flatMap(colorCharsOf));
        return COLOR_ORDER.filter(color => chars.has(color));
    }

    get manaValue() {
        return this.parts.reduce((sum, part) => sum + manaValueOf(part), 0);
    }

    get isLand() {
        return this.primaryType === 'Land';
    }

    get isToken() {
        return TOKEN_PATTERN.test(this.fullSuperType);
    }

    get isBasicLand() {
        return BASIC_LAND_PATTERN.test(this.fullSuperType);
    }

    get isHorizontal() {
        return HORIZONTAL_PATTERN.test(this.fullSuperType);
    }

    faceCost(useAdvancedMana) {
        if (!useAdvancedMana) return this.manaValue;
        if (this.parts.length === 1) return advancedCostOf(this.parts[0]);
        return this.manaValue;
    }

    get producedMana() {
        const abilities = new Set();
        for (const part of this.parts) {
            const partAbilities = producedManaOf(part, subtypesOf(part), this.isLand);
            for (const ability of partAbilities) abilities.add(ability);
        }
        return [...abilities];
    }

    toFaceJSON(imageUrl, useAdvancedMana) {
        const face = {
            name: this.name,
            type: this.primaryType,
            cost: this.faceCost(useAdvancedMana),
            image: imageUrl
        };
        if (useAdvancedMana && this.producedMana.length)
            face._mana = this.producedMana;
        return face;
    }
}
