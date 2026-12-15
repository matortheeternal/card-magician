const NON_ALPHANUMERIC = /[^a-z0-9]+/g;
const EDGE_HYPHENS = /^-+|-+$/g;
const DEFAULT_SET_CODE = 'custom';
const DEFAULT_CARD_SLUG = 'card';

function slugify(value, fallback) {
    const slug = String(value ?? '')
        .toLowerCase()
        .replace(NON_ALPHANUMERIC, '-')
        .replace(EDGE_HYPHENS, '');
    return slug || fallback;
}

export function normalizeSetCode(setCode) {
    return slugify(setCode, DEFAULT_SET_CODE);
}

export function assignCardIds(cards, setCode) {
    const prefix = normalizeSetCode(setCode);
    const counts = new Map();
    const ids = new Map();
    for (const card of cards) {
        const base = `${prefix}-${slugify(card.baseName, DEFAULT_CARD_SLUG)}`;
        const seen = counts.get(base) ?? 0;
        counts.set(base, seen + 1);
        ids.set(card, seen === 0 ? base : `${base}-${seen + 1}`);
    }
    return ids;
}
