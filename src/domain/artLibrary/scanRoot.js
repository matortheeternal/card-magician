import platform from '../../shared/platformAdapter.js';
import ArtAsset from './ArtAsset.js';
import { matchMoves, reconcileScan } from './scanReconciliation.js';

async function hashAddition(root, scanned) {
    try {
        const hash = await platform.hashFile(await root.filePath(scanned.path));
        return { scanned, hash };
    } catch (error) {
        log('art-library').warn(`Could not hash ${scanned.path}`, error);
        return { scanned, hash: null };
    }
}

function hashAdditions(root, added, missing) {
    if (!missing.length) return added.map(scanned => ({ scanned, hash: null }));
    return Promise.all(added.map(scanned => hashAddition(root, scanned)));
}

async function listImages(root) {
    try {
        const scanned = await platform.scanImageFolder(root.path);
        return scanned.filter(image => !root.isIgnored(image.path));
    } catch (error) {
        log('art-library').warn(`Art folder unavailable: ${root.path}`, error);
        return null;
    }
}

function looksUnavailable(images, assets) {
    return !images || (images.length === 0 && assets.length > 0);
}

export async function scanRoot(library, root) {
    const assets = library.assetsOf(root);
    const images = await listImages(root);
    root.isOffline = looksUnavailable(images, assets);
    if (root.isOffline) return;
    const { modified, added, missing } = reconcileScan(assets, images);
    for (const change of modified) change.asset.updateFromScan(change.scanned);
    const hashed = await hashAdditions(root, added, missing);
    const { moves, added: newImages, removed } = matchMoves(missing, hashed);
    for (const move of moves) move.asset.moveTo(move.scanned);
    library.removeAssets(removed);
    library.addAssets(newImages.map(scanned => ArtAsset.fromScan(root, scanned)));
    library.markRootDirty(root);
}
