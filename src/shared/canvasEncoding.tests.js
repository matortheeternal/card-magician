import { encodeCanvas, hashCanvas } from './canvasEncoding.js';

function paintedCanvas(seed = 0, background = null) {
    const canvas = document.createElement('canvas');
    canvas.width = 120;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, 120, 80);
    }
    const gradient = ctx.createLinearGradient(0, 0, 120, 80);
    gradient.addColorStop(0, `rgba(${200 - seed}, 40, 40, 0.3)`);
    gradient.addColorStop(1, 'rgba(30, 160, 90, 0.9)');
    ctx.fillStyle = gradient;
    ctx.fillRect(10, 10, 100, 60);
    ctx.fillStyle = '#123';
    ctx.font = '16px serif';
    ctx.fillText('Encode', 20, 45);
    return canvas;
}

async function blobBytes(blob) {
    return [...new Uint8Array(await blob.arrayBuffer())];
}

function dataUrlBytes(dataUrl) {
    return [...Uint8Array.fromBase64(dataUrl.slice(dataUrl.indexOf(',') + 1))];
}

async function decodedPixels(blob) {
    const bitmap = await createImageBitmap(blob, { premultiplyAlpha: 'none' });
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    return [...ctx.getImageData(0, 0, bitmap.width, bitmap.height).data];
}

describe('encodeCanvas', () => {
    it('produces the same bytes as toDataURL for opaque images', async () => {
        const canvas = paintedCanvas(0, 'white');
        for (const [type, quality] of [
            ['image/png'], ['image/jpeg', 0.92], ['image/webp', 0.95]
        ]) {
            const blob = await encodeCanvas(canvas, type, quality);
            expect(blob.type).toBe(type);
            expect(await blobBytes(blob))
                .toEqual(dataUrlBytes(canvas.toDataURL(type, quality)));
        }
    });

    // The PNG compression differs from toDataURL's, and lossy WebP can differ by
    // a few levels in partly transparent pixels.
    it('keeps the exact pixels of a PNG with transparency', async () => {
        const canvas = paintedCanvas();
        const blob = await encodeCanvas(canvas, 'image/png');
        const expected = await (await fetch(canvas.toDataURL('image/png'))).blob();
        expect(await decodedPixels(blob)).toEqual(await decodedPixels(expected));
    });

    it('encodes the canvas as it was when called', async () => {
        const canvas = paintedCanvas(0, 'white');
        const expected = dataUrlBytes(canvas.toDataURL('image/jpeg', 0.92));
        const encoding = encodeCanvas(canvas, 'image/jpeg', 0.92);
        canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
        expect(await blobBytes(await encoding)).toEqual(expected);
    });

    it('returns null for an empty canvas', async () => {
        const canvas = document.createElement('canvas');
        canvas.width = 0;
        expect(await encodeCanvas(canvas, 'image/png')).toBeNull();
    });
});

describe('hashCanvas', () => {
    it('matches for identical pixels and differs otherwise', async () => {
        const first = await hashCanvas(paintedCanvas());
        expect(await hashCanvas(paintedCanvas())).toBe(first);
        expect(await hashCanvas(paintedCanvas(50))).not.toBe(first);
    });
});

