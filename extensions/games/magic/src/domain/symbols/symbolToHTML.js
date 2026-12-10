import { colorKeys } from '../colors/colorOrder.js';

const rawSymbolTypes = ['typedMana', 'tap', 'untap', 'energy'];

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
    resolve: (sym, size) => `${size}/phyrexian/${getKey(sym)}.png`
}, {
    match: sym => sym.type === 'colorlessHybridMana',
    resolve: (sym, size) => `${size}/hybrid2/c${getKey(sym)}.png`,
    oversized: true,
}, {
    match: sym => sym.type === 'genericHybridMana',
    resolve: (sym, size) => `${size}/hybrid2/2${getKey(sym)}.png`,
    oversized: true,
}, {
    match: sym => sym.type === 'fiveColorHybridMana',
    resolve: (sym, size) => `${size}/hybrid5/wubrg.png`,
    oversized: true,
}, {
    match: sym => sym.type === 'threeColorHybridMana',
    resolve: (sym, size) => `${size}/hybrid3/${getKey(sym)}.png`,
    oversized: true,
}, {
    match: sym => sym.type === 'twoColorHybridMana',
    resolve: (sym, size) => `${size}/hybrid2/${getKey(sym)}.png`,
    oversized: true,
}, {
    match: sym => sym.type === 'halfMana',
    resolve: (sym, size) => `${size}/half/${getKey(sym)}.png`,
}, {
    match: sym => {
        if (sym.type === 'variableMana') return true;
        if (sym.type !== 'genericMana') return false;
        const num = parseInt(sym.raw);
        return (num >= 0) && (num <= 20);
    },
    resolve: (sym, size) => `${size}/num/${sym.raw.toLowerCase()}.png`,
}, {
    match: sym => {
        return (sym.type === 'typedMana' && sym.raw.toLowerCase() === 's')
            || (sym.type === 'colorlessMana')
            || (sym.type === 'coloredMana');
    },
    resolve: (sym, size) => `${size}/single/${getKey(sym)}.png`,
}, {
    match: sym => sym.type === 'energy',
    resolve: () => `flat/single/e.png`
}, {
    match: sym => sym.type === 'tap' || sym.type === 'untap',
    resolve: (sym, size) => `${size}/tap/${getKey(sym)}.png`,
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
    const circleUrl = ctx.resolveAsset(`symbols/${size}/circle.png`);
    return symbolAbbr(circleUrl, sym.raw.toUpperCase());
}

export function symbolToHTML(ctx, sym, size) {
    const artwork = ctx.customManaSymbols.artwork(sym, size);
    if (artwork) return symbolAbbr(artwork.url, '', artwork.oversized);
    const adapter = imagePathAdapters.find(adapter => adapter.match(sym));
    if (!adapter && sym.raw.length > 1)
        return noSymbol(sym);
    if (!adapter)
        return circleWithText(ctx, sym, size);

    const imagePath = adapter.resolve(sym, size);
    return symbolAbbr(ctx.resolveAsset(`symbols/${imagePath}`), '', adapter.oversized);
}
