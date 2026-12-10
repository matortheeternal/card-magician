export default class Cardskin {
    #files;
    #pies;

    constructor(directory, metadata, files, pies = {}) {
        this.directory = directory;
        this.metadata = metadata;
        this.#files = files;
        this.#pies = pies;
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

    pie(colorKey) {
        if (Object.hasOwn(this.#pies, colorKey)) return this.#pies[colorKey];
        const inline = this.metadata.colors?.[colorKey]?.pie;
        return inline && typeof inline === 'object' ? inline : null;
    }
}
