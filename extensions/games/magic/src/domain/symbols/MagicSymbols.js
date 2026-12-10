import { ActivationCost, ManaCost } from 'mana-scribe';
import ColorIdentity from '../ColorIdentity.js';
import { getCardFaces } from '../cardModels.js';
import { getKey, symbolToHTML } from './symbolToHTML.js';
import { colorKeys } from '../colors/colorOrder.js';

function colorProfile(face) {
    const manaCost = ManaCost.parse(face.manaCost?.toString() ?? '');
    const identity = ColorIdentity.fromCardFace({ ...face, manaCost });
    return { identity, manaCost };
}

const HYBRID_PREFIX = {
    twoColorHybridMana: '',
    genericHybridMana: '2',
    colorlessHybridMana: 'c'
};

function hybridSymbol(profiles, colors) {
    if (!colors.length) return null;
    const sources = profiles.flatMap(({ identity }) => identity.colors);
    if (!sources.every(({ sources }) => sources.hybrid && !sources.normal)) return null;
    const symbols = profiles.flatMap(({ manaCost }) => manaCost.symbols);
    const key = colors.join('');
    return symbols.find(symbol =>
        Object.hasOwn(HYBRID_PREFIX, symbol.type) && getKey(symbol) === key) ?? null;
}

export default class MagicSymbols {
    constructor(game) {
        this.game = game;
    }

    initializeCardFace(face) {
        const methods = ['parseSymbols', 'symbolsToHTML', 'resolveColorSymbolIcon'];
        for (const name of methods) {
            Object.defineProperty(face, name, {
                value: this[name].bind(this),
                writable: true,
                configurable: true
            });
        }
    }

    parseSymbols(str, ordered = true) {
        const cost = ActivationCost.parse(str);
        return ordered ? cost.orderedSymbols : cost.symbols;
    }

    symbolsToHTML(symbols, useTall = false) {
        const size = useTall ? 'tall' : 'flat';
        return symbols.map(sym => symbolToHTML(this.game, sym, size)).join('');
    }

    cardColorIcons(card) {
        const faces = getCardFaces(card).flatMap(face =>
            [face, face.top, face.bottom, face.adventure].filter(Boolean));
        const profiles = faces.map(colorProfile);
        const colors = new Set(profiles.flatMap(({ identity }) =>
            identity.colors.map(color => color.char)));
        const ordered = colorKeys().filter(color => colors.has(color));
        const hybrid = hybridSymbol(profiles, ordered);
        if (hybrid) return [this.hybridIcon(hybrid)];
        return (ordered.length ? ordered : ['c'])
            .map(color => this.resolveColorSymbolIcon(color));
    }

    hybridIcon(symbol) {
        const artwork = this.game.customManaSymbols?.artwork(symbol, 'flat');
        if (artwork) return artwork.url;
        const key = HYBRID_PREFIX[symbol.type] + getKey(symbol);
        return '/' + this.game.resolveAsset(`symbols/flat/hybrid2/${key}.png`);
    }

    resolveColorSymbolIcon(colorId) {
        if (colorId === 'm') return '/' + this.game.resolveAsset('multicolor.svg');
        const customColor = this.game.customManaSymbols?.customColor(colorId);
        if (customColor) return customColor.artwork('flat').url;
        return '/' + this.game.resolveAsset(`symbols/flat/single/${colorId}.png`);
    }
}
