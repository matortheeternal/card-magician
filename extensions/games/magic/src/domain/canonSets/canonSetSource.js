import JsonFileCache from './JsonFileCache.js';
import { fetchScryfallSets, searchScryfallCards } from './scryfallApi.js';
import { scryfallCardData } from './layouts/scryfallLayouts.js';

const L = localize('game-magic-statistics');
const CACHE_SEGMENTS = ['cache', 'magic', 'scryfall'];
const CANON_SET_TYPES = new Set(['expansion', 'core', 'draft_innovation']);
const WEEK = 7 * 24 * 60 * 60 * 1000;

const cache = new JsonFileCache({
    segments: CACHE_SEGMENTS, version: 2, freshness: WEEK
});

function isReleasedBoosterSet(set, today) {
    return CANON_SET_TYPES.has(set.set_type) && !set.digital
        && set.card_count > 0 && set.released_at <= today;
}

function setSummary(set) {
    return { code: set.code, name: set.name, releasedAt: set.released_at };
}

async function downloadSets() {
    const today = new Date().toISOString().slice(0, 10);
    const sets = await fetchScryfallSets();
    return sets.filter(set => isReleasedBoosterSet(set, today)).map(setSummary);
}

async function downloadSetCards(code) {
    const cards = await searchScryfallCards(`e:${code} is:booster -t:basic -is:digital`);
    return cards.map(scryfallCardData);
}

export function listCanonSets() {
    return cache.get('sets', downloadSets);
}

export function loadCanonSetCards(code) {
    return cache.get(`cards-${code}`, () => downloadSetCards(code));
}

export function canonSetCacheLocation() {
    return {
        id: 'canon-sets',
        label: L`Canon set card lists`,
        description: L`Card lists downloaded from Scryfall to compare your set with
            canon sets. Clearing them is safe: they are downloaded again when you
            compare with a set.`,
        segments: CACHE_SEGMENTS
    };
}
