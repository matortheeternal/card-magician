import platform from '../../shared/platformAdapter.js';
import { imageMimeTypeForData } from '../../shared/imageUtils.js';
import ImageFieldValue from '../card/ImageFieldValue.js';
import ImageSource from '../card/ImageSource.js';
import { hashBytes } from './hashBytes.js';

async function convertToPng(bytes) {
    const image = await createImageBitmap(new Blob([bytes]));
    const canvas = new OffscreenCanvas(image.width, image.height);
    canvas.getContext('2d').drawImage(image, 0, 0);
    image.close();
    return canvas.convertToBlob({ type: 'image/png' });
}

function toCardImage(bytes) {
    const type = imageMimeTypeForData(bytes);
    return type ? new Blob([bytes], { type }) : convertToPng(bytes);
}

export async function createArtImageValue(asset, aspectRatio) {
    const bytes = await platform.readBinaryFile(await asset.filePath());
    const value = await ImageFieldValue.fromFile(await toCardImage(bytes), aspectRatio);
    const hash = asset.hash || await hashBytes(bytes);
    value.source = new ImageSource({ ...asset, hash });
    return value;
}
