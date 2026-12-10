import { encodeCanvas } from '../../../shared/canvasEncoding.js';

const JPEG_QUALITY = 0.92;

export async function canvasToJpeg(canvas) {
    const blob = await encodeCanvas(canvas, 'image/jpeg', JPEG_QUALITY);
    if (!blob) throw new Error('Failed to encode print image');
    return new Uint8Array(await blob.arrayBuffer());
}
