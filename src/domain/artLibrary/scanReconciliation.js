export function reconcileScan(assets, scanned) {
    const scannedByPath = new Map(scanned.map(image => [image.path, image]));
    const result = { unchanged: [], modified: [], added: [], missing: [] };
    for (const asset of assets) {
        const image = scannedByPath.get(asset.path);
        scannedByPath.delete(asset.path);
        if (!image) {
            result.missing.push(asset);
            continue;
        }
        if (asset.matchesScan(image)) {
            result.unchanged.push(asset);
            continue;
        }
        result.modified.push({ asset, scanned: image });
    }
    result.added = [...scannedByPath.values()];
    return result;
}

export function matchMoves(missing, hashedAdditions) {
    const missingByHash = new Map();
    for (const asset of missing)
        if (asset.hash) missingByHash.set(asset.hash, asset);
    const result = { moves: [], added: [], removed: [] };
    for (const { scanned, hash } of hashedAdditions) {
        const asset = missingByHash.get(hash);
        if (!asset) {
            result.added.push(scanned);
            continue;
        }
        missingByHash.delete(hash);
        result.moves.push({ asset, scanned });
    }
    const moved = new Set(result.moves.map(move => move.asset));
    result.removed = missing.filter(asset => !moved.has(asset));
    return result;
}
