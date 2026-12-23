const ASSETS_PER_REQUEST = 250;
const SURE_DISTANCE = 1;
const CLOSE_DISTANCE = 3;
const MIN_RIVAL_GAP = 5;
const NO_RIVAL_DISTANCE = 11;
const SEARCH_DISTANCE = CLOSE_DISTANCE + MIN_RIVAL_GAP - 1;

function batches(items) {
    const result = [];
    for (let start = 0; start < items.length; start += ASSETS_PER_REQUEST)
        result.push(items.slice(start, start + ASSETS_PER_REQUEST));
    return result;
}

function hashesOf(asset) {
    return [asset.perceptualHash, asset.centerHash].filter(Boolean);
}

function nearestFirst(results) {
    const nearest = new Map();
    for (const result of results) {
        const { key } = result.art;
        const known = nearest.get(key);
        if (!known || result.distance < known.distance) nearest.set(key, result);
    }
    return [...nearest.values()].sort((a, b) => a.distance - b.distance);
}

export function acceptedMatch(results) {
    const [best, ...others] = nearestFirst(results);
    if (!best || best.distance > CLOSE_DISTANCE) return null;
    if (best.distance <= SURE_DISTANCE) return best.art;
    const rival = others.find(result => result.art.artist !== best.art.artist);
    const gap = (rival?.distance ?? NO_RIVAL_DISTANCE) - best.distance;
    return gap >= MIN_RIVAL_GAP ? best.art : null;
}

async function matchBatch(source, assets, matches) {
    const hashes = assets.flatMap(hashesOf);
    const results = await source.match(hashes, SEARCH_DISTANCE);
    let index = 0;
    for (const asset of assets) {
        const count = hashesOf(asset).length;
        const art = acceptedMatch(results.slice(index, index + count).flat());
        index += count;
        if (art) matches.set(asset.id, art);
    }
}

export async function findImageMatches(source, assets) {
    const matches = new Map();
    const hashed = assets.filter(asset => hashesOf(asset).length);
    for (const batch of batches(hashed)) await matchBatch(source, batch, matches);
    return matches;
}
