export function normalizeTag(text) {
    return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function countTags(assets) {
    const counts = new Map();
    for (const asset of assets)
        for (const tag of asset.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    return [...counts].sort(([a], [b]) => a.localeCompare(b));
}
