const PATH_SEPARATOR = /[\\/]/;
const TRAILING_SLASHES = /\/+$/;
const LEADING_SLASHES = /^\/+/;
const HASH_LENGTH = 8;

function encodeRelativePath(relativePath) {
    return relativePath
        .replace(LEADING_SLASHES, '')
        .split(PATH_SEPARATOR)
        .filter(Boolean)
        .map(encodeURIComponent)
        .join('/');
}

export default class ImageUrls {
    constructor(baseUrl) {
        this.baseUrl = String(baseUrl ?? '').replace(TRAILING_SLASHES, '');
    }

    urlForPath(relativePath) {
        const encoded = encodeRelativePath(relativePath);
        if (!this.baseUrl) return encoded;
        return `${this.baseUrl}/${encoded}`;
    }

    urlFor(card, faceKey) {
        const imageExport = activeProject.getImageExport(card, faceKey);
        if (!imageExport?.filePath) return this.warnMissing(card, faceKey);
        const url = this.urlForPath(imageExport.filePath);
        const hash = imageExport.hash?.slice(0, HASH_LENGTH);
        return hash ? `${url}?h=${hash}` : url;
    }

    warnMissing(card, faceKey) {
        log('export').warn(
            `TCG Arena: no exported ${faceKey} image for "${card.baseName}". `
            + 'Export card images before exporting to TCG Arena.'
        );
        return '';
    }
}
