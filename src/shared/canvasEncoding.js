const EMPTY_DATA_URL = 'data:,';

// canvas.toBlob and convertToBlob encode during renderer idle periods and can
// stall for seconds when the renderer has none (7dab126a), so canvases are
// encoded synchronously with toDataURL. Its base64 is decoded directly:
// fetching the data URL instead costs about as much as the encoding itself.
function decodeDataUrl(dataUrl) {
    const comma = dataUrl.indexOf(',');
    const type = dataUrl.slice(5, dataUrl.indexOf(';'));
    const base64 = dataUrl.slice(comma + 1);
    return new Blob([Uint8Array.fromBase64(base64)], { type });
}

/**
 * Encodes a canvas as an image file.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {string} [type]
 * @param {number} [quality]
 * @returns {Promise<Blob|null>} null for an empty (0 x 0) canvas.
 */
export async function encodeCanvas(canvas, type = 'image/png', quality) {
    const dataUrl = canvas.toDataURL(type, quality);
    if (dataUrl === EMPTY_DATA_URL) return null;
    if (typeof Uint8Array.fromBase64 === 'function') return decodeDataUrl(dataUrl);
    const response = await fetch(dataUrl);
    return response.blob();
}
