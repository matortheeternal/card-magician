export function drawRegion(ctx, bitmap, left, width, height) {
    const scale = Math.max(width / bitmap.width, height / bitmap.height);
    const drawWidth = bitmap.width * scale;
    const drawHeight = bitmap.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, 0, width, height);
    ctx.clip();
    ctx.drawImage(bitmap, left + (width - drawWidth) / 2, (height - drawHeight) / 2,
                  drawWidth, drawHeight);
    ctx.restore();
}

export async function loadBitmaps(images) {
    return Promise.all(images.map(image => image && createImageBitmap(image)));
}
