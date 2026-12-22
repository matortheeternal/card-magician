import platform from '../../../shared/platformAdapter.js';
import {
    cardReaderModelsLocation
} from '../../../domain/import/images/cardReaderModels.js';
import StorageLocation from './StorageLocation.js';
import ClearableLocation from './ClearableLocation.js';
import ImageCacheLocation from './ImageCacheLocation.js';
import CardClipboardLocation from './CardClipboardLocation.js';
import ExtensionsLocation from './ExtensionsLocation.js';
import platform from '../../../shared/platformAdapter.js';

const L = localize('storage-settings');

function cardReaderLocations() {
    if (!platform.canRunCardReader) return [];
    return [new ClearableLocation(cardReaderModelsLocation())];
}

function gameCacheLocations() {
    const locations = window.activeGame?.cacheLocations ?? [];
    return locations.map(location => new ClearableLocation(location));
}

function artLibraryLocations() {
    if (!platform.canManageArtLibrary) return [];
    return [
        new StorageLocation({
            id: 'art-library',
            label: L`Art library`,
            description: L`Folders, tags, and credits of your art library. The images
                themselves stay in their own folders.`,
            segments: ['art-library', 'assets']
        }),
        new ClearableLocation({
            id: 'art-thumbnails',
            label: L`Art thumbnails`,
            description: L`Small previews of art library images. Clearing them is safe:
                they are rebuilt as images are displayed.`,
            segments: ['art-library', 'thumbs']
        })
    ];
}

export function createStorageLocations() {
    return [
        new ImageCacheLocation({
            id: 'image-cache',
            label: L`Composite image cache`,
            description: L`Card frame layers built by combining images are saved here so
                cards render faster. Clearing the cache is safe: images are rebuilt as
                cards are displayed.`,
            segments: ['cache', 'images']
        }),
        ...cardReaderLocations(),
        ...gameCacheLocations(),
        ...artLibraryLocations(),
        new ExtensionsLocation({
            id: 'extensions',
            label: L`Extensions`,
            description: L`Installed games, templates, card parts and exporters.`,
            root: 'extensions'
        }),
        new CardClipboardLocation({
            id: 'card-clipboard',
            label: L`Card clipboard`,
            description: L`Copies of cards placed on the clipboard, including their
                images, so they can be pasted into other projects. Clearing keeps the
                cards currently on the clipboard.`,
            segments: ['card-clipboard']
        }),
        new StorageLocation({
            id: 'scripts',
            label: L`Scripts`,
            description: L`Your scripts for automating card edits.`,
            segments: ['scripts']
        }),
        new StorageLocation({
            id: 'preferences',
            label: L`Preferences`,
            description: L`Application and game preferences, such as recent projects.`,
            segments: ['storage']
        }),
        new ClearableLocation({
            id: 'error-reports',
            label: L`Error reports`,
            description: L`Details of errors, saved to help diagnose problems.`,
            segments: ['errors']
        }),
        new ClearableLocation({
            id: 'log',
            label: L`Application log`,
            description: L`A record of application activity, used for troubleshooting.`,
            segments: ['app.log']
        })
    ];
}
