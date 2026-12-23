import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';

export const libraryTilePresenter = {
    rebuildsThumbnails: true,
    actions: [],
    key: asset => asset.id,
    thumbnailUrl: asset => artLibrary.thumbnailUrl(asset),
    caption: asset => asset.filename,
    subcaption: () => '',
    tooltip: asset => asset.location,
    badge: () => ''
};
