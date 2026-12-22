import { encodeArtImage } from './encodeArtImage.js';
import { outputFormat } from './imageFormats.js';

function noisyCanvas() {
    const canvas = new OffscreenCanvas(24, 16);
    const context = canvas.getContext('2d');
    const image = context.createImageData(24, 16);
    image.data.forEach((_, index) => {
        image.data[index] = index % 4 === 3 ? 255 : (index * 7919) % 256;
    });
    context.putImageData(image, 0, 0);
    return canvas;
}

async function pixels(bytes) {
    const bitmap = await createImageBitmap(new Blob([bytes]));
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d');
    context.drawImage(bitmap, 0, 0);
    return [...context.getImageData(0, 0, bitmap.width, bitmap.height).data];
}

describe('Encoding art images', () => {
    it('saves WebP at full quality without changing any pixels', async () => {
        const png = await noisyCanvas().convertToBlob({ type: 'image/png' });
        const bytes = new Uint8Array(await png.arrayBuffer());
        const webp = await encodeArtImage(bytes, null, outputFormat('webp'), 1);
        expect(await pixels(webp)).toEqual(await pixels(bytes));
    });
});
