import platform from '../../../shared/platformAdapter.js';
import LibraryOperation from './LibraryOperation.js';
import { encodeArtImage } from './encodeArtImage.js';
import { formatExtension } from './imageFormats.js';
import { findFreePath } from './freePaths.js';
import { replaceImageFile } from './replaceImageFile.js';

const ANIMATABLE_EXTENSIONS = ['.gif'];

function withExtension(path, extension) {
    return path.slice(0, path.lastIndexOf('.')) + extension;
}

function isResized(asset, size) {
    return size.width !== asset.width || size.height !== asset.height;
}

function targetPath(asset, format) {
    if (format.extensions.includes(asset.extension)) return asset.path;
    return withExtension(asset.path, formatExtension(format));
}

export default class ConvertOperation extends LibraryOperation {
    constructor(library, profile) {
        super(library);
        this.profile = profile;
    }

    skipReason(asset) {
        if (!asset.width) return 'notIndexed';
        if (ANIMATABLE_EXTENSIONS.includes(asset.extension)) return 'animated';
        if (this.profile.conforms(asset)) return 'conforms';
        return null;
    }

    planItem(asset) {
        return {
            asset,
            format: this.profile.targetFormat(asset),
            size: this.profile.targetSize(asset),
            quality: this.profile.qualityFor(asset)
        };
    }

    keepsOriginal({ asset, size }, input, output) {
        return this.profile.shrinkOnly && !isResized(asset, size)
            && output.length >= input.length;
    }

    async apply(item) {
        const { asset, format, size, quality } = item;
        const bytes = await platform.readBinaryFile(await asset.filePath());
        const output = await encodeArtImage(bytes, size, format, quality / 100);
        if (this.keepsOriginal(item, bytes, output)) return 'notSmaller';
        const to = await findFreePath(asset.root, targetPath(asset, format), asset.path);
        const replacement = { from: asset.path, to, bytes: output, size };
        const stats = await replaceImageFile(asset.root, replacement);
        this.library.relocate(asset, to, stats);
        this.library.reindex(asset);
    }
}
