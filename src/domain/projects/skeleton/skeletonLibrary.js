import sanitize from 'sanitize-filename';
import platform from '../../../shared/platformAdapter.js';
import { readFileEntries } from '../../../shared/fsUtils.js';
import YAMLSerializer from '../serializers/YAMLSerializer.js';
import { SKELETON_EXTENSION } from './SetSkeleton.js';

const SKELETON_EXTENSION_PATTERN = /\.cmsk$/i;
const report = createReporter({ unit: 'skeletonLibrary', label: 'Skeleton Library' });

export async function getSkeletonsDirectory(gameId) {
    return platform.getJoinedPath(appEnvironment.paths.data, 'skeletons', gameId);
}

function defaultSkeletonName(entry) {
    return entry.replace(SKELETON_EXTENSION_PATTERN, '') || entry;
}

async function readLibraryEntry({ entry, path }) {
    try {
        const data = await YAMLSerializer.load(path);
        const cards = Array.isArray(data?.cards) ? data.cards : [];
        return {
            name: data?.name || defaultSkeletonName(entry),
            filePath: path,
            count: cards.length
        };
    } catch (error) {
        report('readLibraryEntry', error, [path]);
        return null;
    }
}

export async function listLibrarySkeletons(gameId) {
    if (!gameId) return [];
    const folderPath = await getSkeletonsDirectory(gameId);
    const entries = await readFileEntries(folderPath);
    const files = entries.filter(({ entry }) => SKELETON_EXTENSION_PATTERN.test(entry));
    const items = await Promise.all(files.map(readLibraryEntry));
    return items.filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
}

export async function saveLibrarySkeleton(gameId, skeleton, baseName = skeleton.name) {
    const folderPath = await getSkeletonsDirectory(gameId);
    await platform.createDirectory(folderPath);
    const safeName = sanitize(baseName || 'skeleton').trim() || 'skeleton';
    const filePath = await platform.getJoinedPath(
        folderPath, `${safeName}${SKELETON_EXTENSION}`
    );
    await skeleton.save(filePath);
    return filePath;
}

export async function deleteLibrarySkeleton(filePath) {
    if (!filePath || !await platform.checkFileExists(filePath)) return;
    await platform.rmrf(filePath);
}
