import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
    cardTensor, cutLineCrop, keepByMask, linesFromMaps, rescaleLine, scaledCard
} from './detector.js';
import { extractVisualInputs, runVisualModels } from './visual.js';
import { readLineCrops } from './reader.js';

export function expandHome(filePath) {
    if (typeof filePath !== 'string') return '';
    const trimmed = filePath.trim();
    if (trimmed === '~') return os.homedir();
    if (trimmed.startsWith('~/') || trimmed.startsWith('~\\'))
        return path.join(os.homedir(), trimmed.slice(2));
    return trimmed;
}

async function exists(target) {
    try {
        await fs.access(target);
        return true;
    } catch {
        return false;
    }
}

/**
 * Resolves a model directory. Accepts either the ONNX export folder directly
 * (containing config.json + detector.onnx) or an MTGRR checkout root
 * (containing data/onnx/v1-int8).
 */
export async function resolveModelDirectory(folderPath) {
    const expanded = expandHome(folderPath);
    if (!expanded) {
        throw new Error(
            'Model folder is not configured. Set it in Application Settings.'
        );
    }
    const resolved = path.resolve(expanded);
    if (await exists(path.join(resolved, 'config.json')))
        return resolved;
    const nested = path.join(resolved, 'data', 'onnx', 'v1-int8');
    if (await exists(path.join(nested, 'config.json')))
        return nested;
    throw new Error(
        `ONNX model bundle (config.json) not found in ${resolved} or ${nested}`
    );
}

/**
 * Game-agnostic ONNX card reader engine.
 * Loads detector, visual, and text reader sessions from a model directory,
 * and exposes two-stage inference so each game supplies its own layout rules,
 * art rules, and text assembly.
 */
export default class CardReaderEngine {
    #ort;
    #decodeImage;
    #config;
    #masks;
    #detector;
    #reader;
    #visuals;
    #cachedPath = null;
    #cachedImage = null;

    constructor({ ort, decodeImage, config, masks, detector, reader, visuals }) {
        this.#ort = ort;
        this.#decodeImage = decodeImage;
        this.#config = config;
        this.#masks = masks;
        this.#detector = detector;
        this.#reader = reader;
        this.#visuals = visuals;
    }

    static async #createSession(ort, modelPath, providers) {
        for (const executionProviders of providers) {
            try {
                return await ort.InferenceSession.create(
                    modelPath, { executionProviders }
                );
            } catch {
                // Fall through to next provider (e.g. CPU when WebGPU is unavailable).
            }
        }
        return ort.InferenceSession.create(modelPath, { executionProviders: ['cpu'] });
    }

    static async load(modelDir, { ort, decodeImage, executionProviders } = {}) {
        const dir = await resolveModelDirectory(modelDir);
        const configPath = path.join(dir, 'config.json');
        const config = JSON.parse(await fs.readFile(configPath, 'utf8'));
        const masksPath = path.join(dir, 'masks.json');
        const masks = (await exists(masksPath))
            ? JSON.parse(await fs.readFile(masksPath, 'utf8'))
            : {};

        const providerAttempts = executionProviders
            ? [executionProviders]
            : [['webgpu', 'cpu'], ['cpu']];
        const create = file => {
            return CardReaderEngine.#createSession(ort, file, providerAttempts);
        };

        const [detector, reader] = await Promise.all([
            create(path.join(dir, 'detector.onnx')),
            create(path.join(dir, 'reader.onnx'))
        ]);

        const visuals = {};
        for (const task of Object.keys(config.visual.outputs)) {
            const file = path.join(dir, `visual-${task}.onnx`);
            visuals[task] = await create(file);
        }

        return new CardReaderEngine({
            ort, decodeImage, config, masks, detector, reader, visuals
        });
    }

    get config() {
        return this.#config;
    }

    async #getDecoded(imagePath) {
        if (this.#cachedPath === imagePath && this.#cachedImage)
            return this.#cachedImage;
        const image = await this.#decodeImage(imagePath);
        this.#cachedPath = imagePath;
        this.#cachedImage = image;
        return image;
    }

    /**
     * Stage 1: decode image, scale to detector width, run detector + visual models.
     */
    async detectCard(imagePath) {
        let image;
        try {
            image = await this.#getDecoded(imagePath);
        } catch (error) {
            return { error: `unreadable image: ${error.message}` };
        }

        const detCfg = this.#config.detector;
        const { image: scaled, scale } = scaledCard(image, detCfg.width);
        const { data, dims, height, width } = cardTensor(scaled, detCfg.multiple);
        const inputName = this.#detector.inputNames[0];
        const outputName = this.#detector.outputNames[0];
        const detOut = await this.#detector.run({
            [inputName]: new this.#ort.Tensor('float32', data, dims)
        });
        const maps = detOut[outputName];
        const found = linesFromMaps(
            maps.data, maps.dims, height, width, detCfg.regions, detCfg.stride
        );
        const visualInputs = extractVisualInputs(scaled, found, this.#config.visual);
        const seen = await runVisualModels(
            this.#visuals, visualInputs, this.#config.visual, this.#ort
        );
        return { width: image.width, height: image.height, scale, found, seen };
    }

    /**
     * Stage 2: filter detected lines by maskKey (if present), cut crops from the
     * full-resolution image, and run the text reader model.
     */
    async readCardLines(imagePath, scale, foundLines, maskKey = null) {
        const maskRows = maskKey ? this.#masks[maskKey] ?? null : null;
        const kept = keepByMask(foundLines, maskRows);
        if (!kept.length) return [];

        const image = await this.#getDecoded(imagePath);
        const fileLines = kept.map(line => rescaleLine(line, 1 / scale));
        const cropHeight = this.#config.reader.height;
        const crops = fileLines.map(line => cutLineCrop(image, line, cropHeight));
        const texts = await readLineCrops(
            this.#reader, crops, this.#config.reader, this.#ort
        );
        return fileLines.map((line, i) => ({ ...line, text: texts[i] }));
    }

    async dispose() {
        this.#cachedPath = null;
        this.#cachedImage = null;
        await this.#detector.release?.();
        await this.#reader.release?.();
        for (const session of Object.values(this.#visuals))
            await session.release?.();
    }
}
