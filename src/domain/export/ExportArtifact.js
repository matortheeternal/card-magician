import { encodeCanvas, hashCanvas } from '../../shared/canvasEncoding.js';

export default class ExportArtifact {
    /**
     * Encodes a canvas as image file bytes off the main thread. The canvas is
     * copied before this returns, so it can be drawn on again right away.
     *
     * @param {HTMLCanvasElement} canvas
     * @param {string} type - MIME type, such as image/jpeg.
     * @param {number} [quality]
     * @returns {Promise<Uint8Array|undefined>} undefined for an empty canvas.
     */
    static async encodeCanvas(canvas, type, quality) {
        const blob = await encodeCanvas(canvas, type, quality);
        if (!blob) return;
        return new Uint8Array(await blob.arrayBuffer());
    }

    /**
     * Hashes a canvas's size and pixels off the main thread.
     *
     * @param {HTMLCanvasElement} canvas
     * @returns {Promise<string>}
     */
    static hashCanvas(canvas) {
        return hashCanvas(canvas);
    }

    /**
     * Whether the export may go on to the next output while this artifact is
     * being hashed, encoded and written. Only artifacts whose hash() and
     * toBuffer() don't render anything, and don't read state that later outputs
     * change, should say so.
     *
     * @returns {boolean}
     */
    get savesInBackground() {
        return false;
    }

    /**
     * @abstract
     * Returns a Uint8Array or string to use when writing this artifact to disk.
     *
     * @returns {Promise<Uint8Array|string>}
     */
    async toBuffer() {
        throw new Error('Not implemented');
    }

    async hash(bytes) {
        return '';
    }
}

window.ExportArtifact = ExportArtifact;
