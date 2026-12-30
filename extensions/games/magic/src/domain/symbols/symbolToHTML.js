import { colorKeys } from '../colors/colorOrder.js';
import { inlineSymbols } from './art/inlineSymbols.js';
import { loyaltyShieldSvg } from './art/loyaltyShieldSvg.js';

const rawSymbolTypes = [
    'typedMana', 'tap', 'untap', 'energy', 'ticket', 'pawprint', 'phyrexian'
];

export function getKey(sym) {
    const order = [...colorKeys(), 'c'];
    if (rawSymbolTypes.includes(sym.type))
        return sym.raw.toLowerCase();
    if (sym.colors.length === 0) return 'c';
    return sym.colors
        .map(c => c.toLowerCase())
        .sort((a, b) => order.indexOf(a) - order.indexOf(b))
        .join('');
}

const imagePathAdapters = [{
    match: sym => {
        return sym.type === 'colorlessPhyrexianMana'
            || sym.type === 'coloredPhyrexianMana';
    },
    resolve: (sym, size) => `${size}/phyrexian/${getKey(sym)}.webp`,
    oversized: true,
}, {
    match: sym => sym.type === 'colorlessHybridMana',
    resolve: (sym, size) => `${size}/hybrid2/c${getKey(sym)}.webp`,
    oversized: true,
}, {
    match: sym => sym.type === 'genericHybridMana',
    resolve: (sym, size) => `${size}/hybrid2/2${getKey(sym)}.webp`,
    oversized: true,
}, {
    match: sym => sym.type === 'fiveColorHybridMana',
    resolve: (sym, size) => `${size}/hybrid5/wubrg.webp`,
    oversized: true,
}, {
    match: sym => sym.type === 'threeColorHybridMana',
    resolve: (sym, size) => `${size}/hybrid3/${getKey(sym)}.webp`,
    oversized: true,
}, {
    match: sym => sym.type === 'twoColorHybridMana',
    resolve: (sym, size) => `${size}/hybrid2/${getKey(sym)}.webp`,
    oversized: true,
}, {
    match: sym => sym.type === 'halfMana',
    resolve: (sym, size) => `${size}/half/${getKey(sym)}.webp`,
}, {
    match: sym => {
        if (sym.type === 'variableMana') return true;
        if (sym.type !== 'genericMana') return false;
        const num = parseInt(sym.raw);
        return (num >= 0) && (num <= 20);
    },
    resolve: (sym, size) => `${size}/num/${sym.raw.toLowerCase()}.webp`,
}, {
    match: sym => {
        return (sym.type === 'typedMana' && sym.raw.toLowerCase() === 's')
            || (sym.type === 'colorlessMana')
            || (sym.type === 'coloredMana');
    },
    resolve: (sym, size) => `${size}/single/${getKey(sym)}.webp`,
}, {
    match: sym => sym.type === 'tap' || sym.type === 'untap',
    resolve: (sym, size) => `${size}/tap/${getKey(sym)}.webp`,
}];

const symbolAbbr = (imageUrl, text = '', oversized = false) => {
    const classes = ['sym'];
    if (oversized) classes.push('oversized');
    const style = `background-image: url('${imageUrl}')`;
    return `<abbr class="${classes.join(' ')}" style="${style}">${text}</abbr>`;
};

const warned = {};

function noSymbol(sym) {
    if (!warned[sym.raw]) {
        log('render').warn('No image path adapter found for ' + sym.raw);
        warned[sym.raw] = true;
    }
    return '';
}

function circleWithText(ctx, sym, size) {
    const circleUrl = ctx.resolveAsset(`symbols/${size}/circle.webp`);
    return symbolAbbr(circleUrl, sym.raw.toUpperCase());
}

const LOYALTY_SHIELD_STYLE = 'width: 1.55em; height: 0.95em;';

export function loyaltyShieldToHTML(cost) {
    return `<abbr class="sym loyalty-shield" style="${LOYALTY_SHIELD_STYLE}">`
        + `${loyaltyShieldSvg(cost)}</abbr>`;
}

export function symbolToHTML(ctx, sym, size) {
    const artwork = ctx.customManaSymbols.artwork(sym, size);
    if (artwork) return symbolAbbr(artwork.url, '', artwork.oversized);
    const inlineSvg = inlineSymbols[sym.type];
    if (inlineSvg) return `<abbr class="sym">${inlineSvg}</abbr>`;
    const adapter = imagePathAdapters.find(adapter => adapter.match(sym));
    if (!adapter && sym.raw.length > 1)
        return noSymbol(sym);
    if (!adapter)
        return circleWithText(ctx, sym, size);

    const imagePath = adapter.resolve(sym, size);
    return symbolAbbr(ctx.resolveAsset(`symbols/${imagePath}`), '', adapter.oversized);
}
