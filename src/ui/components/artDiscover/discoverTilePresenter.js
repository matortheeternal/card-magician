export function createDiscoverTilePresenter(isInLibrary, inLibraryLabel) {
    return {
        rebuildsThumbnails: false,
        key: result => result.key,
        thumbnailUrl: result => result.imageUrl,
        caption: result => result.caption,
        tooltip: result => result.description,
        badge: result => isInLibrary(result) ? inLibraryLabel : ''
    };
}
