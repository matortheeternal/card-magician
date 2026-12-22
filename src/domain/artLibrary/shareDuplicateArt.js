import platform from '../../shared/platformAdapter.js';
import { artLibrary } from './ArtLibrary.js';

function assetsBySize(assets) {
    const bySize = new Map();
    for (const asset of assets.filter(each => each.hash)) {
        if (!bySize.has(asset.size)) bySize.set(asset.size, []);
        bySize.get(asset.size).push(asset);
    }
    return bySize;
}

function isInsideLibrary(filePath) {
    return artLibrary.roots.some(root => root.overlaps(filePath));
}

async function candidates(folder, bySize) {
    const files = await platform.scanImageFolder(folder);
    const matching = files.filter(file => bySize.has(file.size));
    const located = await Promise.all(matching.map(async file => ({
        ...file, filePath: await platform.getJoinedPath(folder, file.path)
    })));
    return located.filter(file => !isInsideLibrary(file.filePath));
}

async function shareCandidate(file, bySize) {
    const hash = await platform.hashFile(file.filePath);
    const asset = bySize.get(file.size).find(each => each.hash === hash);
    if (!asset) return null;
    return platform.shareFile(await asset.filePath(), file.filePath, hash);
}

function record(result, file, method) {
    if (method === 'already') result.already++;
    if (method !== 'clone' && method !== 'link') return;
    result.shared++;
    result.bytes += file.size;
}

async function tryShare(file, bySize, result) {
    try {
        record(result, file, await shareCandidate(file, bySize));
    } catch (error) {
        log('art-library').warn(`Could not share ${file.filePath}`, error);
        result.failed++;
    }
}

export async function shareDuplicateArt(folder, reporter) {
    await artLibrary.open();
    const bySize = assetsBySize(artLibrary.assets);
    const files = await candidates(folder, bySize);
    const result = { shared: 0, already: 0, failed: 0, bytes: 0 };
    reporter.setMax(files.length);
    for (const file of files) {
        await tryShare(file, bySize, result);
        reporter.increment();
    }
    return result;
}
