const SHARED_COLORS = new Set(['U', 'B', 'R', 'G']);

function assetUrl(path) {
    return new URL(`../assets/${path}.webp`, import.meta.url).pathname;
}

function fileName(symbol, style) {
    const raw = symbol.raw.toUpperCase();
    if (symbol.type === 'tap') return `${style}/t`;
    if (symbol.type !== 'coloredMana') return null;
    if (raw === 'W') return `${style}/w`;
    return SHARED_COLORS.has(raw) ? `shared/${raw.toLowerCase()}` : null;
}

export default function oldSymbolUrl(symbol, style) {
    if (activeGame.customManaSymbols?.artwork(symbol, 'flat')) return null;
    const name = fileName(symbol, style);
    return name && assetUrl(name);
}
