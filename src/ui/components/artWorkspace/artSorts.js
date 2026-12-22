const L = localize('art-workspace');

function pixelCount(asset) {
    return asset.width * asset.height;
}

function byNewest(a, b) {
    return b.addedAt - a.addedAt;
}

function byLocation(a, b) {
    return a.location.localeCompare(b.location);
}

function byLargest(a, b) {
    return pixelCount(b) - pixelCount(a);
}

export function getArtSorts() {
    return [
        { id: 'added', label: L`Newest first`, compare: byNewest },
        { id: 'name', label: L`Name`, compare: byLocation },
        { id: 'size', label: L`Largest first`, compare: byLargest }
    ];
}
