export default class Cardskin {
    #files;

    constructor(directory, metadata, files) {
        this.directory = directory;
        this.metadata = metadata;
        this.#files = files;
    }

    get id() {
        return this.metadata.id;
    }

    get name() {
        return this.metadata.name || this.id;
    }

    get gameId() {
        return this.metadata.gameId;
    }

    has(path) {
        return this.#files.has(path);
    }

    url(path) {
        return this.directory.url(path);
    }

    glyphUrl(colorKey) {
        const glyph = this.metadata.colors?.[colorKey]?.glyph;
        return glyph ? this.url(glyph) : null;
    }
}
