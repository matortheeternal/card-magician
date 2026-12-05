import imageCache from '../../../domain/graphics/ImageCache.js';
import StorageLocation from './StorageLocation.js';

const L = localize('storage-settings');

export default class ImageCacheLocation extends StorageLocation {
    get action() {
        return {
            label: L`Clear Cache`,
            variant: 'danger',
            perform: () => imageCache.clear()
        };
    }
}
