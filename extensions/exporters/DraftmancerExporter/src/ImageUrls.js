const PATH_SEPARATOR = /[\\/]/;
const TRAILING_SLASHES = /\/+$/;
const HASH_LENGTH = 8;

export default class ImageUrls {
    constructor(baseUrl) {
        this.baseUrl = baseUrl.replace(TRAILING_SLASHES, '');
    }

    urlFor(card, faceKey) {
        const imageExport = activeProject.getImageExport(card, faceKey);
        if (!imageExport?.filePath) return this.warnMissing(card, faceKey);
        const path = imageExport.filePath
            .split(PATH_SEPARATOR)
            .map(encodeURIComponent)
            .join('/');
        return `${this.baseUrl}/${path}?h=${imageExport.hash.slice(0, HASH_LENGTH)}`;
    }

    warnMissing(card, faceKey) {
        log('export').warn(
            `Draftmancer: no exported ${faceKey} image for "${card.baseName}". `
            + 'Export card images before exporting to Draftmancer.'
        );
    }
}
