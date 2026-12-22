function sourceHashes(card) {
    const hashes = new Set();
    for (const [, image] of card.files.fields) {
        const hash = image?.source?.hash;
        if (hash) hashes.add(hash);
    }
    return hashes;
}

function countCard(usage, card) {
    for (const hash of sourceHashes(card)) usage.set(hash, (usage.get(hash) ?? 0) + 1);
}

export function countArtUsage(cards) {
    const usage = new Map();
    for (const card of cards) countCard(usage, card);
    return usage;
}
