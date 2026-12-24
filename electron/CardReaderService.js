const READER_WORKERS = 2;

async function importReader() {
    try {
        return await import('mtgrr');
    } catch (error) {
        if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
        throw new Error('Importing card images is not available in this build.', {
            cause: error
        });
    }
}

async function loadPool(options) {
    const { CardReaderPool } = await importReader();
    return CardReaderPool.load({ ...options, workers: READER_WORKERS });
}

export default class CardReaderService {
    #loadReader;
    #reader = null;

    constructor(loadReader = loadPool) {
        this.#loadReader = loadReader;
    }

    async open(cacheDir) {
        await this.close();
        this.#reader = await this.#loadReader({ cacheDir });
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
