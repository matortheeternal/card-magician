import { encodeCanvas } from '../../../shared/canvasEncoding.js';

function decodeOptions(size) {
    const orientation = { imageOrientation: 'from-image' };
    if (!size) return orientation;
    return {
        ...orientation,
        resizeWidth: size.width,
        resizeHeight: size.height,
        resizeQuality: 'high'
    };
}

function decode(bytes, size) {
    return createImageBitmap(new Blob([bytes]), decodeOptions(size));
}

export async function readImageSize(bytes) {
    const image = await decode(bytes);
    const size = { width: image.width, height: image.height };
    image.close();
    return size;
}

export async function encodeArtImage(bytes, size, format, quality) {
    const image = await decode(bytes, size);
    const canvas = new OffscreenCanvas(image.width, image.height);
    canvas.getContext('2d').drawImage(image, 0, 0);
    image.close();
    const blob = await encodeCanvas(canvas, format.type, quality);
    return new Uint8Array(await blob.arrayBuffer());
}
