import { STAMP_SIZE, newStampCanvas } from './stampCanvas.js';

function alphaAt(pixels, x, y) {
    return pixels[(y * STAMP_SIZE + x) * 4 + 3];
}

function opaqueColumns(pixels, y) {
    const columns = [];
    for (let x = 0; x < STAMP_SIZE; x++) {
        if (alphaAt(pixels, x, y) === 0) continue;
        columns.push(x);
    }
    return columns;
}

export default function opaqueBounds(image) {
    const canvas = newStampCanvas();
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, STAMP_SIZE, STAMP_SIZE);
    const pixels = ctx.getImageData(0, 0, STAMP_SIZE, STAMP_SIZE).data;
    const bounds = { left: STAMP_SIZE, top: STAMP_SIZE, right: 0, bottom: 0 };
    for (let y = 0; y < STAMP_SIZE; y++) {
        const columns = opaqueColumns(pixels, y);
        if (!columns.length) continue;
        bounds.left = Math.min(bounds.left, columns[0]);
        bounds.right = Math.max(bounds.right, columns.at(-1) + 1);
        bounds.top = Math.min(bounds.top, y);
        bounds.bottom = y + 1;
    }
    return {
        x: bounds.left,
        y: bounds.top,
        width: bounds.right - bounds.left,
        height: bounds.bottom - bounds.top
    };
}
