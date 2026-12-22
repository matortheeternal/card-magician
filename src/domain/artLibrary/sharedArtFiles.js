import platform from '../../shared/platformAdapter.js';
import { artLibrary } from './ArtLibrary.js';
import { hashBytes } from './hashBytes.js';

async function libraryCopy(hash) {
    await artLibrary.open();
    return artLibrary.assets.find(asset => asset.hash === hash) ?? null;
}

async function shareLibraryCopy(filePath, hash) {
    const asset = await libraryCopy(hash);
    if (!asset) return null;
    try {
        return await platform.shareFile(await asset.filePath(), filePath, hash);
    } catch (error) {
        log('art-library').warn(`Could not share ${asset.location}`, error);
        return null;
    }
}

export async function writeImageFile(filePath, data) {
    const shared = platform.canManageArtLibrary
        && await shareLibraryCopy(filePath, await hashBytes(data));
    if (!shared) await platform.writeBinaryFile(filePath, data);
}
