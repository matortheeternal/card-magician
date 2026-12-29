const SINGLE_KEYS = new Set(['w', 'u', 'b', 'r', 'g', 'c', 's']);

const HYBRID_MAP = {
    'w/u': 'wu', 'u/w': 'wu',
    'w/b': 'wb', 'b/w': 'wb',
    'u/b': 'ub', 'b/u': 'ub',
    'u/r': 'ur', 'r/u': 'ur',
    'b/r': 'br', 'r/b': 'br',
    'b/g': 'bg', 'g/b': 'bg',
    'r/g': 'rg', 'g/r': 'rg',
    'r/w': 'rw', 'w/r': 'rw',
    'g/w': 'gw', 'w/g': 'gw',
    'g/u': 'gu', 'u/g': 'gu',
};

const PHYREXIAN_MAP = {
    'w/p': 'pw', 'p/w': 'pw',
    'u/p': 'pu', 'p/u': 'pu',
    'b/p': 'pb', 'p/b': 'pb',
    'r/p': 'pr', 'p/r': 'pr',
    'g/p': 'pg', 'p/g': 'pg',
    'c/p': 'pc', 'p/c': 'pc',
};

const GENERIC_PATTERN = /^(\d+|[xyz])$/i;

export const NOTCH_CENTERS = [
    [60.58, 86.20],
    [45.46, 119.54],
    [41.28, 156.10],
    [40.27, 193.30],
    [47.02, 233.79],
    [70.76, 271.76],
];

export const BASE_SYMBOL_SIZE = 29.1;

function assetUrl(name) {
    return new URL(`../assets/${name}.webp`, import.meta.url).pathname;
}

export function symbolAsset(raw) {
    const key = String(raw || '').trim().toLowerCase();
    if (SINGLE_KEYS.has(key)) return { url: assetUrl(key) };
    if (HYBRID_MAP[key]) return { url: assetUrl(HYBRID_MAP[key]) };
    if (PHYREXIAN_MAP[key]) return { url: assetUrl(PHYREXIAN_MAP[key]) };
    if (GENERIC_PATTERN.test(key)) return { text: key.toUpperCase() };
    return null;
}

export function notchPosition(index, count) {
    if (count <= NOTCH_CENTERS.length) {
        const [x, y] = NOTCH_CENTERS[index];
        return { x, y, size: BASE_SYMBOL_SIZE };
    }
    const maxIndex = NOTCH_CENTERS.length - 1;
    const t = (index * maxIndex) / (count - 1);
    const low = Math.floor(t);
    const high = Math.min(maxIndex, low + 1);
    const frac = t - low;
    const [x0, y0] = NOTCH_CENTERS[low];
    const [x1, y1] = NOTCH_CENTERS[high];
    const size = Math.max(18, (BASE_SYMBOL_SIZE * NOTCH_CENTERS.length) / count);
    return {
        x: x0 + (x1 - x0) * frac,
        y: y0 + (y1 - y0) * frac,
        size
    };
}
