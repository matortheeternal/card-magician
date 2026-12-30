import compactObject from '../compactObject.js';

const SUBTYPE_SEPARATOR = /\s+/;
const COLOR_ORDER = ['W', 'U', 'B', 'R', 'G'];
const REQUIRED_KEYS = ['name', 'mana_cost', 'type'];

function trimText(value) {
    return String(value ?? '').trim();
}

function manaCostText(model) {
    return model.manaCost?.toString(true, false) ?? '';
}

function subtypesOf(model) {
    return (model.subType ?? '').split(SUBTYPE_SEPARATOR).filter(Boolean);
}

function colorCharsOf(model) {
    return (model.colors ?? []).map(color => String(color.char).toUpperCase());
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

    get layout() {
        return undefined;
    }

    joinParts(read, separator = ' // ') {
        return this.parts.map(read).map(trimText).filter(Boolean).join(separator);
    }

    firstPartValue(key) {
        return this.parts.map(part => part[key]).find(Boolean);
    }

    get name() {
        return this.joinParts(part => part.name);
    }

    get manaCost() {
        return this.joinParts(manaCostText);
    }

    get type() {
        return this.joinParts(part => part.superType);
    }

    get subtypes() {
        return [...new Set(this.parts.flatMap(subtypesOf))];
    }

    get oracleText() {
        const strip = window.activeGame?.stripInlineFormatting;
        return this.joinParts(part => {
            const text = part.rulesText;
            return strip && text ? strip(text) : text;
        }, '\n//\n');
    }

    get colors() {
        const chars = new Set([this.face, ...this.parts].flatMap(colorCharsOf));
        return COLOR_ORDER.filter(color => chars.has(color));
    }

    toJSON() {
        return compactObject({
            name: this.name,
            mana_cost: this.manaCost,
            type: this.type,
            subtypes: this.subtypes,
            oracle_text: this.oracleText,
            power: this.firstPartValue('power'),
            toughness: this.firstPartValue('toughness'),
            loyalty: this.firstPartValue('loyalty'),
            layout: this.layout
        }, REQUIRED_KEYS);
    }
}
