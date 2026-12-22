import platform from '../../../shared/platformAdapter.js';
import { readImageSize } from './encodeArtImage.js';

const TEMPORARY_SUFFIX = '.cm-convert';

function temporaryPath(path) {
    const separator = path.lastIndexOf('/');
    const folder = path.slice(0, separator + 1);
    return `${folder}.${path.slice(separator + 1)}${TEMPORARY_SUFFIX}`;
}

async function verifyImage(filename, expected) {
    const size = await readImageSize(await platform.readBinaryFile(filename));
    if (size.width === expected.width && size.height === expected.height) return;
    throw new Error(`The converted image is ${size.width} × ${size.height}, `
        + `not ${expected.width} × ${expected.height}`);
}

async function writeVerified(filename, bytes, expected) {
    try {
        await platform.writeBinaryFile(filename, bytes);
        await verifyImage(filename, expected);
    } catch (error) {
        await platform.rmrf(filename);
        throw error;
    }
}

async function trashOriginal(original, temporary) {
    try {
        await platform.trashItem(original);
    } catch (error) {
        await platform.rmrf(temporary);
        throw error;
    }
}

export async function replaceImageFile(root, { from, to, bytes, size }) {
    const temporary = await root.filePath(temporaryPath(to));
    const target = await root.filePath(to);
    await writeVerified(temporary, bytes, size);
    await trashOriginal(await root.filePath(from), temporary);
    await platform.moveFile(temporary, target);
    return platform.getStats(target);
}
