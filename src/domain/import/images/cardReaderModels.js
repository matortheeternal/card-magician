import platform from '../../../shared/platformAdapter.js';

const L = localize('import-images');
const CACHE_SEGMENTS = ['cache', 'card-reader-models'];

export function cardReaderModelsLocation() {
    return {
        id: 'card-reader-models',
        label: L`Card reader models`,
        description: L`Models used to read card images when importing them. Clearing
            them is safe: they are downloaded again the next time you import card
            images.`,
        segments: CACHE_SEGMENTS
    };
}

export function cardReaderModelsPath() {
    return platform.getJoinedPath(appEnvironment.paths.data, ...CACHE_SEGMENTS);
}
