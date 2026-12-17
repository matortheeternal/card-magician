import crypto from 'node:crypto';
import ort from 'onnxruntime-node';
import CardReaderEngine from '../host/cardReader/CardReaderEngine.js';
import { decodeRgbImage } from '../host/cardReader/decodeImage.js';

export default class CardReaderSessions {
    #sessions = new Map();

    async open(modelDir) {
        const engine = await CardReaderEngine.load(modelDir, {
            ort,
            decodeImage: decodeRgbImage
        });
        const id = crypto.randomUUID();
        this.#sessions.set(id, engine);
        return id;
    }

    #get(sessionId) {
        const engine = this.#sessions.get(sessionId);
        if (!engine) throw new Error(`Unknown card reader session: ${sessionId}`);
        return engine;
    }

    detect(sessionId, imagePath) {
        return this.#get(sessionId).detectCard(imagePath);
    }

    readLines(sessionId, imagePath, scale, foundLines, maskKey = null) {
        return this.#get(sessionId).readCardLines(imagePath, scale, foundLines, maskKey);
    }

    async close(sessionId) {
        const engine = this.#sessions.get(sessionId);
        if (!engine) return;
        this.#sessions.delete(sessionId);
        await engine.dispose();
    }

    async closeAll() {
        const engines = [...this.#sessions.values()];
        this.#sessions.clear();
        await Promise.all(engines.map(engine => engine.dispose().catch(() => {})));
    }
}
