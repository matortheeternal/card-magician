import CardImageArtifact from '../../../CardImagesExporter/src/CardImageArtifact.js';

export default class MemoizedCardImageArtifact extends CardImageArtifact {
    hash() {
        return this._hash ??= super.hash();
    }

    toBuffer() {
        return this._buffer ??= super.toBuffer();
    }
}
