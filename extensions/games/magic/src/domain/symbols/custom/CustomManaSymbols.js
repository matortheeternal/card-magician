import BaseSymbolFaces from '../art/baseSymbolFaces.js';
import generatedSymbols from '../art/generatedSymbols.js';
import { kindOf } from './customSymbolKinds.js';
import CustomColoredMana from './CustomColoredMana.js';

const L = localize('custom-mana-symbols');
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

const registrationMessages = {
    AlreadyRegisteredError: symbol => L`${symbol} is already in use by another symbol.`,
    SchemaError: symbol => L`${symbol} cannot be used. Use one character that is not `
        + L`a built-in symbol such as T, X, C or a number.`,
    ReservedSymbolError: symbol => L`${symbol} is reserved for multicolor.`
};

function registrationMessage(item, error) {
    const message = registrationMessages[error.name];
    if (!message) throw error;
    return message(item.symbol);
}

export default class CustomManaSymbols {
    #symbols = new Map();
    #errors = new Map();
    #artwork = new Map();
    #base = null;
    #generation = 0;

    constructor(registry, managers, loadAsset) {
        this.registry = registry;
        this.managers = managers;
        this.loadAsset = loadAsset;
    }

    get enabledColors() {
        return this.managers.colors.collection.filter(item => item.enabled);
    }

    get knownSymbols() {
        return this.managers.symbols.collection.filter(item => kindOf(item));
    }

    prepareAll() {
        return Promise.all([
            ...this.enabledColors.map(item => CustomColoredMana.prepare(item)),
            ...this.knownSymbols.map(item => kindOf(item).prepare(item))
        ]);
    }

    async refresh() {
        const generation = ++this.#generation;
        this.#base ??= BaseSymbolFaces.load(this.loadAsset);
        const base = await this.#base;
        const symbols = await this.prepareAll();
        if (generation !== this.#generation) return;
        this.base = base;
        this.clear();
        for (const symbol of symbols)
            this.register(symbol);
    }

    clear() {
        for (const id of this.#symbols.keys())
            this.registry.remove(id);
        this.#symbols.clear();
        this.#errors.clear();
        this.#artwork.clear();
    }

    register(symbol) {
        if (!symbol.item.symbol) {
            this.#errors.set(symbol.item, L`Enter a single character for this symbol.`);
            return;
        }
        try {
            symbol.register(this.registry);
            this.#symbols.set(symbol.id, symbol);
        } catch (error) {
            this.#errors.set(symbol.item, registrationMessage(symbol.item, error));
        }
    }

    get availableLetters() {
        return LETTERS.filter(letter => this.registry.isAvailable(letter));
    }

    errorFor(item) {
        return this.#errors.get(item) ?? '';
    }

    find(id) {
        return this.#symbols.get(id);
    }

    get customColors() {
        return [...this.#symbols.values()].filter(symbol => symbol.isColor);
    }

    customColor(colorKey) {
        const symbol = this.find(colorKey.toUpperCase());
        return symbol?.isColor ? symbol : null;
    }

    isCustom(id) {
        return this.#symbols.has(id);
    }

    colorFace(id) {
        return this.find(id)?.face ?? this.base.color(id);
    }

    phyrexianFace(id) {
        return { color: this.colorFace(id).color, glyph: this.base.phyrexianGlyph };
    }

    get genericFace() {
        return this.base.generic;
    }

    get colorlessFace() {
        return this.base.colorless;
    }

    artwork(sym, size) {
        const key = `${sym.type}:${sym.raw}:${size}`;
        if (this.#artwork.has(key)) return this.#artwork.get(key);
        const generator = generatedSymbols.find(entry => entry.match(sym, this));
        const artwork = generator?.render(sym, this, size) ?? null;
        this.#artwork.set(key, artwork);
        return artwork;
    }
}
