import imageCache from '../../../domain/graphics/ImageCache.js';
import ClearableLocation from './ClearableLocation.js';

export default class ImageCacheLocation extends ClearableLocation {
    clear() {
        return imageCache.clear();
    }
}
