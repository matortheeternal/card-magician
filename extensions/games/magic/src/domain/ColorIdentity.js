import { isArtifact, isLand, getImplicitLandSymbols } from './cardTraits/cardTypes.js';
import { ActivationCost, ManaCost } from 'mana-scribe';
import { colorKeys, isColorKey } from './colors/colorOrder.js';
import { addsAnyColorMana } from './anyColorMana.js';

const MANA_SYMBOL_PATTERN = /{[^{}]+}/g;
const REMINDER_TEXT_PATTERN = /\([^()]*\)/g;

function addColor(colors, colorCharacter, sourceKey = 'normal') {
    const char = colorCharacter.toLowerCase();
    colors[char] ??= { char, sources: {} };
    colors[char].sources[sourceKey] = true;
}

function appearance(identity, face) {
    return {
        colors: identity.colors.map(color => color.char).join(''),
        colorless: identity.isColorless(),
        hybrid: identity.isHybrid(),
        multicolor: identity.isMulticolor(),
        land: Boolean(isLand(face) || identity.isLand()),
        artifactColor: identity.colors.length === 1 && Boolean(identity.isArtifact()),
        artifact: Boolean(isArtifact(face) || identity.isArtifact()),
    };
}

export default class ColorIdentity {
    constructor() {
        this.colorSources = {};
        this.override = null;
        this.colors = [];
    }

    static addsAnyColorMana(rulesText) {
        return addsAnyColorMana(rulesText);
    }

    static fromCardFace(cardFace, { includeOverride = true } = {}) {
        const identity = new this();
        const manaSymbols = getManaCostSymbols(cardFace.manaCost);
        if (manaSymbols.length)
            identity.addColorSource('card', manaSymbols);
        identity.addColorSource('type', getImplicitLandSymbols(cardFace));
        if (cardFace.rulesText && isLand(cardFace)) {
            identity.addColorSource(
                'text',
                getTextSymbols(cardFace.rulesText),
                false,
                addsAnyColorMana(cardFace.rulesText)
            );
        }
        if (includeOverride && cardFace.colorOverride)
            identity.setOverride(cardFace.colorOverride.join(''));
        return identity;
    }

    static commanderColors(face) {
        const identity = this.fromCardFace(face);
        const rulesText = (face.rulesText ?? '').replace(REMINDER_TEXT_PATTERN, '');
        identity.addColorSource('rules', getTextSymbols(rulesText));
        const overrideColors = identity.override ? identity.getColorsFromOverride() : {};
        return Object.keys({ ...identity.getColorsFromSources(), ...overrideColors });
    }

    static normalizeColorOverride(face) {
        if (!face.colorOverride) return;
        const identity = this.fromCardFace(face, { includeOverride: false });
        const automatic = appearance(identity, face);
        identity.setOverride(face.colorOverride.join(''));
        const overridden = appearance(identity, face);
        if (Object.keys(automatic).every(key => automatic[key] === overridden[key]))
            delete face.colorOverride;
    }

    getColorsFromSources() {
        const colors = {};
        Object.values(this.colorSources).forEach(src => {
            if (src.commanderOnly) return;
            src.symbols.forEach(sym => {
                if (!sym.colors.length) return;
                const sourceKey = sym.hybrid ? 'hybrid' : 'normal';
                sym.colors.forEach(c => addColor(colors, c, sourceKey));
            });
        });
        return colors;
    }

    getColorsFromOverride() {
        const colors = {};
        this.override.split('').forEach(char => {
            if (!isColorKey(char)) return;
            addColor(colors, char, 'override');
        });
        return colors;
    }

    getColors() {
        const colors = this.override
            ? this.getColorsFromOverride()
            : this.getColorsFromSources();
        return colorKeys().reduce((acc, c) => {
            if (colors[c]) acc.push(colors[c]);
            return acc;
        }, []);
    }

    addColorSource(key, symbols, commanderOnly = false, anyColor = false) {
        this.colorSources[key] = {
            commanderOnly,
            symbols,
            anyColor: !commanderOnly && Boolean(anyColor)
        };
        this.colors = this.getColors();
    }

    hasAnyColorSource() {
        if (this.override) return false;
        return Object.values(this.colorSources).some(
            src => !src.commanderOnly && src.anyColor
        );
    }

    setOverride(str) {
        this.override = str && str.length ? str : null;
        this.colors = this.getColors();
    }

    isColorless() {
        if (this.override && this.override.includes('c')) return true;
        if (this.isMulticolor()) return false;
        return this.colors.length === 0;
    }

    isMulticolor() {
        if (this.override && this.override.includes('m')) return true;
        if (this.hasAnyColorSource()) return true;
        return (this.colors.length > 2) || (
            (this.colors.length === 2)
            && !this.isHybrid()
        );
    }

    isHybrid() {
        if (this.override && this.override.includes('h')) return true;
        if (this.hasAnyColorSource()) return false;
        return (this.colors.length === 2)
            && this.colors.every(c => c.sources.hybrid && !c.sources.normal);
    }

    get indicatorColors() {
        return this.override ? this.colors : [];
    }

    colorKey(face) {
        if (this.isMulticolor()) return 'm';
        if (this.isArtifact()) return 'a';
        if (this.colors.length === 1) return this.colors[0].char;
        return isArtifact(face) ? 'a' : 'c';
    }

    isLand() {
        return this.override && this.override.includes('l');
    }

    isArtifact() {
        return this.override && this.override.includes('a');
    }
}

function getManaCostSymbols(manaCost) {
    if (!manaCost) return [];
    if (typeof manaCost === 'string') return ManaCost.parse(manaCost).symbols;
    return manaCost.symbols ?? [];
}

function getTextSymbols(rulesText) {
    const symbols = [];
    for (const match of rulesText.matchAll(MANA_SYMBOL_PATTERN)) {
        const cost = ActivationCost.parse(match[0]);
        symbols.push(...cost.symbols);
    }
    return symbols;
}

export function getCardFaceColors(cardFace) {
    return ColorIdentity.fromCardFace(cardFace).getColors();
}

export function getPrintedColors(face) {
    const { manaCost, colorOverride } = face;
    return getCardFaceColors({ manaCost, colorOverride })
        .map(color => color.char.toUpperCase());
}
