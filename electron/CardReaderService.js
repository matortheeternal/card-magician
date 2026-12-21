import { CardReader } from 'mtgrr';

export default class CardReaderService {
    #cacheDir;
    #loadReader;
    #reader = null;

    constructor(cacheDir, loadReader = options => CardReader.load(options)) {
        this.#cacheDir = cacheDir;
        this.#loadReader = loadReader;
    }

    async open(models) {
        await this.close();
        const options = { models: models || undefined, cacheDir: this.#cacheDir };
        this.#reader = await this.#loadReader(options);
    }

    read(imagePath) {
        if (!this.#reader) throw new Error('The card reader is not open.');
        return this.#reader.read(imagePath, { art: true });
    }

    async close() {
        const reader = this.#reader;
        this.#reader = null;
        await reader?.dispose();
    }
}
