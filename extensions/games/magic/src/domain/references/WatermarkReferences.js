import CollectionReferences from './CollectionReferences.js';
import { CUSTOM_WATERMARK_PREFIX } from '../watermarks/CustomWatermarks.js';

export default class WatermarkReferences extends CollectionReferences {
    renameValue(value, oldId, newId) {
        if (value !== `${CUSTOM_WATERMARK_PREFIX}${oldId}`) return value;
        return `${CUSTOM_WATERMARK_PREFIX}${newId}`;
    }
}
