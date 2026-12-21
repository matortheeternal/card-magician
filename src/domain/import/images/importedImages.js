import ImageFieldValue from '../../card/ImageFieldValue.js';

function imageValue(bytes) {
    return ImageFieldValue.fromFile(new Blob([bytes], { type: 'image/png' }));
}

export async function placeImages(cardData, images = {}) {
    for (const [fieldPath, bytes] of Object.entries(images)) {
        const keys = fieldPath.split('.');
        const field = keys.pop();
        const parent = keys.reduce((value, key) => value?.[key], cardData);
        if (parent) parent[field] = await imageValue(bytes);
    }
    return cardData;
}
