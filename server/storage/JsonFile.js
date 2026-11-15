import fs from 'node:fs/promises';
import { writeFile } from '../../host/atomicFile.js';

async function modifiedTime(filename) {
    try {
        return (await fs.stat(filename)).mtimeMs;
    } catch (error) {
        if (error.code === 'ENOENT') return null;
        throw error;
    }
}

export default class JsonFile {
    #value;
    #modifiedAt;

    constructor(filename, fallback) {
        this.filename = filename;
        this.fallback = fallback;
    }

    async read() {
        const modifiedAt = await modifiedTime(this.filename);
        if (modifiedAt === null) return structuredClone(this.fallback);
        if (modifiedAt === this.#modifiedAt) return this.#value;
        this.#value = JSON.parse(await fs.readFile(this.filename, 'utf8'));
        this.#modifiedAt = modifiedAt;
        return this.#value;
    }

    async write(value) {
        await writeFile(this.filename, JSON.stringify(value, null, 2));
        this.#value = value;
        this.#modifiedAt = await modifiedTime(this.filename);
    }

    async update(change) {
        const next = change(structuredClone(await this.read()));
        await this.write(next);
        return next;
    }
}
