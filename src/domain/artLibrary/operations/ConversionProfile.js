import { LOSSLESS_FORMAT_ID, outputFormat, outputFormatOf } from './imageFormats.js';

export const KEEP_FORMAT = 'keep';
export const DEFAULT_QUALITY = 90;

function limitScale(limit, length) {
    return limit ? limit / length : 1;
}

export default class ConversionProfile {
    constructor({ maxWidth = 0, maxHeight = 0, format = KEEP_FORMAT,
        quality = DEFAULT_QUALITY } = {}) {
        this.maxWidth = maxWidth;
        this.maxHeight = maxHeight;
        this.format = format;
        this.quality = quality;
    }

    static load(data) {
        return data ? new this(data) : null;
    }

    get keepsFormat() {
        return this.format === KEEP_FORMAT;
    }

    get changesNothing() {
        return this.keepsFormat && !this.maxWidth && !this.maxHeight;
    }

    targetFormat(asset) {
        if (!this.keepsFormat) return outputFormat(this.format);
        return outputFormatOf(asset.extension) ?? outputFormat(LOSSLESS_FORMAT_ID);
    }

    targetSize({ width, height }) {
        const widthScale = limitScale(this.maxWidth, width);
        const scale = Math.min(1, widthScale, limitScale(this.maxHeight, height));
        return {
            width: Math.max(1, Math.round(width * scale)),
            height: Math.max(1, Math.round(height * scale))
        };
    }

    needsResize(asset) {
        return (this.maxWidth && asset.width > this.maxWidth)
            || (this.maxHeight && asset.height > this.maxHeight);
    }

    conforms(asset) {
        const format = this.targetFormat(asset);
        return format.extensions.includes(asset.extension) && !this.needsResize(asset);
    }

    save() {
        const { maxWidth, maxHeight, format, quality } = this;
        return { maxWidth, maxHeight, format, quality };
    }
}
