export function imageToCanvas(img) {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, img.width, img.height);
    return { canvas, ctx, imageData };
}

export function newCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    return { canvas, ctx };
}

export function scaledPixels(image, width, height) {
    const { ctx } = newCanvas(width, height);
    ctx.drawImage(image, 0, 0, width, height);
    return ctx.getImageData(0, 0, width, height).data;
}

export function loadImage(url) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = e => reject(
            new Error(`Failed to load image ${url}, ${e.message}`)
        );
        img.src = url;
    });
}

export function getImageSize(url) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            resolve({
                width: img.naturalWidth,
                height: img.naturalHeight
            });
        };
        img.onerror = e => reject(
            new Error(`Failed to load image ${url}, ${e.message}`)
        );
        img.src = url;
    });
}


const PNG_SIGNATURE = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
const RIFF_SIGNATURE = [0x52, 0x49, 0x46, 0x46];
const WEBP_SIGNATURE = [0x57, 0x45, 0x42, 0x50];
const GIF_SIGNATURE = [0x47, 0x49, 0x46, 0x38];

const IMAGE_FORMATS = [
    { match: hasPngMagic, mimeType: 'image/png', extension: '.png' },
    { match: hasJpegMagic, mimeType: 'image/jpeg', extension: '.jpg' },
    { match: hasWebpMagic, mimeType: 'image/webp', extension: '.webp' },
    { match: hasGifMagic, mimeType: 'image/gif', extension: '.gif' }
];

export const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

function matchesAt(bytes, signature, offset = 0) {
    return bytes.length >= offset + signature.length
        && signature.every((value, index) => bytes[offset + index] === value);
}

function hasPngMagic(bytes) {
    return matchesAt(bytes, PNG_SIGNATURE);
}

function hasJpegMagic(bytes) {
    return bytes.length >= 3
        && bytes[0] === 0xFF
        && bytes[1] === 0xD8
        && bytes[2] === 0xFF;
}

function hasWebpMagic(bytes) {
    return matchesAt(bytes, RIFF_SIGNATURE, 0) && matchesAt(bytes, WEBP_SIGNATURE, 8);
}

function hasGifMagic(bytes) {
    return matchesAt(bytes, GIF_SIGNATURE);
}

function detectImageFormat(data) {
    const bytes = new Uint8Array(data);
    return IMAGE_FORMATS.find(({ match }) => match(bytes)) ?? null;
}

/**
 * Returns the image mime type for a given buffer of data.
 *
 * @param {ArrayBuffer} data - image bytes loaded from disk.
 * @returns {'image/jpeg'|'image/png'|'image/webp'|'image/gif'}
 */
export function determineImageType(data) {
    const format = detectImageFormat(data);
    if (format) return format.mimeType;
    throw new Error('Unknown image type');
}

export function imageMimeTypeForData(data) {
    return detectImageFormat(data)?.mimeType ?? null;
}

export function imageExtensionForData(data, fallback = '.jpg') {
    if (!data) return fallback;
    return detectImageFormat(data)?.extension ?? fallback;
}
