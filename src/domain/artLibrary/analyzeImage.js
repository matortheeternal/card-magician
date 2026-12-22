const THUMBNAIL_SIZE = 384;
const THUMBNAIL_QUALITY = 0.85;

function toHex(buffer) {
    return [...new Uint8Array(buffer)]
        .map(byte => byte.toString(16).padStart(2, '0'))
        .join('');
}

async function hashBytes(bytes) {
    return toHex(await crypto.subtle.digest('SHA-256', bytes));
}

function thumbnailSize(width, height) {
    const scale = Math.min(1, THUMBNAIL_SIZE / Math.max(width, height));
    return {
        resizeWidth: Math.max(1, Math.round(width * scale)),
        resizeHeight: Math.max(1, Math.round(height * scale))
    };
}

async function encodeThumbnail(image) {
    const thumbnail = await createImageBitmap(image, {
        ...thumbnailSize(image.width, image.height),
        resizeQuality: 'high'
    });
    const canvas = new OffscreenCanvas(thumbnail.width, thumbnail.height);
    canvas.getContext('2d').drawImage(thumbnail, 0, 0);
    thumbnail.close();
    return canvas.convertToBlob({ type: 'image/webp', quality: THUMBNAIL_QUALITY });
}

export async function analyzeImage(bytes) {
    const image = await createImageBitmap(new Blob([bytes]), {
        imageOrientation: 'from-image'
    });
    try {
        return {
            hash: await hashBytes(bytes),
            width: image.width,
            height: image.height,
            thumbnail: await encodeThumbnail(image)
        };
    } finally {
        image.close();
    }
}
