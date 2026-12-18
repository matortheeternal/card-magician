const EMPTY_DATA_URL = 'data:,';
const WORKER_COUNT = 2;

// Canvases are encoded and hashed on worker threads, so the renderer's main
// thread can keep rendering. canvas.toBlob waits for renderer idle periods and
// can stall for seconds when the renderer has none (7dab126a), but
// OffscreenCanvas.convertToBlob on an otherwise idle worker doesn't, and it
// produces the same bytes as toDataURL.
const WORKER_SOURCE = `
function toHex(buffer) {
    const bytes = Array.from(new Uint8Array(buffer));
    return bytes.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function run({ operation, bitmap, type, quality }) {
    const { width, height } = bitmap;
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d');
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    if (operation === 'hash') {
        const { data } = context.getImageData(0, 0, width, height);
        const digest = await crypto.subtle.digest('SHA-256', data);
        return width + 'x' + height + ':' + toHex(digest);
    }
    return canvas.convertToBlob({ type, quality });
}

onmessage = async ({ data }) => {
    try {
        postMessage({ id: data.id, value: await run(data) });
    } catch (error) {
        postMessage({ id: data.id, error: String(error?.message ?? error) });
    }
};
`;

const pending = new Map();
let workers = null;
let nextWorker = 0;
let nextId = 0;

function canUseWorkers() {
    return typeof Worker === 'function'
        && typeof OffscreenCanvas === 'function'
        && typeof createImageBitmap === 'function';
}

function onWorkerMessage({ data }) {
    const request = pending.get(data.id);
    if (!request) return;
    pending.delete(data.id);
    if (Object.hasOwn(data, 'error')) {
        request.reject(new Error(data.error));
        return;
    }
    request.resolve(data.value);
}

// A worker that fails to start or crashes takes its requests with it.
function onWorkerError(event) {
    const reason = event.message ?? 'unknown error';
    const error = new Error(`Canvas encoding worker failed: ${reason}`);
    for (const request of pending.values()) request.reject(error);
    pending.clear();
}

function startWorkers() {
    const source = new Blob([WORKER_SOURCE], { type: 'text/javascript' });
    const url = URL.createObjectURL(source);
    return Array.from({ length: WORKER_COUNT }, () => {
        const worker = new Worker(url);
        worker.onmessage = onWorkerMessage;
        worker.onerror = onWorkerError;
        return worker;
    });
}

// The snapshot is taken before the first await, so callers may draw on the
// canvas again as soon as this returns its promise.
function runOnWorker(canvas, request) {
    const snapshot = createImageBitmap(canvas);
    workers ??= startWorkers();
    const worker = workers[nextWorker++ % workers.length];
    const id = nextId++;
    return snapshot.then(bitmap => new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        worker.postMessage({ id, bitmap, ...request }, [bitmap]);
    }));
}

function toHex(buffer) {
    const bytes = Array.from(new Uint8Array(buffer));
    return bytes.map(b => b.toString(16).padStart(2, '0')).join('');
}

function decodeDataUrl(dataUrl) {
    const comma = dataUrl.indexOf(',');
    const type = dataUrl.slice(5, dataUrl.indexOf(';'));
    const base64 = dataUrl.slice(comma + 1);
    return new Blob([Uint8Array.fromBase64(base64)], { type });
}

// Fallback for platforms without OffscreenCanvas workers. The base64 is decoded
// directly: fetching the data URL costs about as much as the encoding itself.
async function encodeOnMainThread(canvas, type, quality) {
    const dataUrl = canvas.toDataURL(type, quality);
    if (dataUrl === EMPTY_DATA_URL) return null;
    if (typeof Uint8Array.fromBase64 === 'function') return decodeDataUrl(dataUrl);
    const response = await fetch(dataUrl);
    return response.blob();
}

async function hashOnMainThread(canvas) {
    const { width, height } = canvas;
    const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return `${width}x${height}:${toHex(digest)}`;
}

function isEmpty(canvas) {
    return !canvas.width || !canvas.height;
}

/**
 * Encodes a canvas as an image file. The canvas is copied before this returns,
 * so it can be drawn on again without waiting for the encoding.
 *
 * @param {HTMLCanvasElement|OffscreenCanvas} canvas
 * @param {string} [type]
 * @param {number} [quality]
 * @returns {Promise<Blob|null>} null for an empty (0 x 0) canvas.
 */
export async function encodeCanvas(canvas, type = 'image/png', quality) {
    if (isEmpty(canvas)) return null;
    if (!canUseWorkers()) return encodeOnMainThread(canvas, type, quality);
    return runOnWorker(canvas, { operation: 'encode', type, quality });
}

/**
 * Returns a SHA-256 hash of a canvas's size and pixels, for telling whether two
 * renders are identical without encoding them.
 *
 * @param {HTMLCanvasElement|OffscreenCanvas} canvas
 * @returns {Promise<string>}
 */
export async function hashCanvas(canvas) {
    if (isEmpty(canvas)) return `${canvas.width}x${canvas.height}:`;
    if (!canUseWorkers()) return hashOnMainThread(canvas);
    return runOnWorker(canvas, { operation: 'hash' });
}
