import platform from '../../shared/platformAdapter.js';

const SCHEMA_VERSION = 1;
const LIBRARY_FILE = 'library.json';
const ASSETS_FOLDER = 'assets';
const THUMBNAILS_FOLDER = 'thumbs';

export function libraryFolderSegments() {
    return [appEnvironment.paths.data, 'art-library'];
}

export function libraryFolder() {
    return platform.getJoinedPath(...libraryFolderSegments());
}

export async function thumbnailsFolder() {
    return platform.getJoinedPath(await libraryFolder(), THUMBNAILS_FOLDER);
}

async function libraryPath(...segments) {
    return platform.getJoinedPath(await libraryFolder(), ...segments);
}

function assetsPath(rootId) {
    return libraryPath(ASSETS_FOLDER, `${rootId}.json`);
}

async function readJson(path, fallback) {
    if (!await platform.checkFileExists(path)) return fallback;
    return JSON.parse(await platform.readFile(path));
}

function writeJson(path, data) {
    return platform.writeFile(path, JSON.stringify({ schemaVersion: SCHEMA_VERSION,
        ...data }));
}

export async function readLibrary() {
    return readJson(await libraryPath(LIBRARY_FILE), { roots: [] });
}

export async function writeLibrary(roots, primaryRoots) {
    await writeJson(await libraryPath(LIBRARY_FILE), {
        roots: roots.map(root => root.save()),
        primaryRoots: primaryRoots.save()
    });
}

export async function readRootAssets(rootId) {
    const { assets } = await readJson(await assetsPath(rootId), { assets: [] });
    return assets;
}

export async function writeRootAssets(rootId, assets) {
    await writeJson(await assetsPath(rootId), {
        assets: assets.map(asset => asset.save())
    });
}

export async function deleteRootAssets(rootId) {
    await platform.rmrf(await assetsPath(rootId));
}

export async function writeThumbnail(hash, blob) {
    const path = await platform.getJoinedPath(await thumbnailsFolder(), `${hash}.webp`);
    await platform.writeBinaryFile(path, await blob.arrayBuffer());
}
