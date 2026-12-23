const L = localize('art-discover');

function canonBadge(canon) {
    if (!canon) return '';
    return canon.cardName ? L`Canon: ${canon.cardName}` : L`Magic-branded`;
}

export function createDiscoverTilePresenter(isInLibrary) {
    return {
        rebuildsThumbnails: false,
        actions: [{ id: 'moreLikeThis', icon: 'stars', label: L`More like this` }],
        key: result => result.key,
        thumbnailUrl: result => result.imageUrl,
        caption: result => result.caption,
        subcaption: result => result.subcaption,
        tooltip: result => result.description,
        badge: result => {
            return isInLibrary(result) ? L`In library` : canonBadge(result.canon);
        }
    };
}
