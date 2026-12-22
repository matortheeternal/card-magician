import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';

export const libraryTilePresenter = {
    rebuildsThumbnails: true,
    key: asset => asset.id,
    thumbnailUrl: asset => artLibrary.thumbnailUrl(asset),
    caption: asset => asset.filename,
    tooltip: asset => asset.location,
    badge: () => ''
};
