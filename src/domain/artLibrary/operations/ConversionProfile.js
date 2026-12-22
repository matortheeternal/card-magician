import {
    LOSSLESS_FORMAT_ID, isLosslessSource, outputFormat, outputFormatOf
} from './imageFormats.js';

export const KEEP_FORMAT = 'keep';
export const DEFAULT_QUALITY = 90;
export const LOSSLESS_QUALITY = 100;
export const CUSTOM_PRESET = 'custom';
export const DEFAULT_PRESET = 'webp';

const SHRINK = { maxShortSide: 1600, format: 'webp', quality: DEFAULT_QUALITY,
    shrinkOnly: true };

export const PRESETS = {
    webp: { ...SHRINK, losslessSourceQuality: DEFAULT_QUALITY },
    'webp-lossless': { ...SHRINK, losslessSourceQuality: LOSSLESS_QUALITY }
};

function limitScale(limit, length) {
    return limit ? limit / length : 1;
}

function shortSide({ width, height }) {
    return Math.min(width, height);
}

const UNUSED_BY_CUSTOM = { maxShortSide: 0, shrinkOnly: false };

function customSettings({ maxWidth = 0, maxHeight = 0, format = KEEP_FORMAT,
    quality = DEFAULT_QUALITY }) {
    return { ...UNUSED_BY_CUSTOM, maxWidth, maxHeight, format, quality };
}

function resolveSettings({ preset = CUSTOM_PRESET, ...custom }) {
    if (!PRESETS[preset]) return { preset: CUSTOM_PRESET, ...customSettings(custom) };
    return { maxWidth: 0, maxHeight: 0, ...PRESETS[preset], preset };
}

export default class ConversionProfile {
    constructor(data = {}) {
        const settings = resolveSettings(data);
        this.preset = settings.preset;
        this.maxWidth = settings.maxWidth;
        this.maxHeight = settings.maxHeight;
        this.maxShortSide = settings.maxShortSide;
        this.format = settings.format;
        this.quality = settings.quality;
        this.losslessSourceQuality = settings.losslessSourceQuality ?? settings.quality;
        this.shrinkOnly = settings.shrinkOnly;
    }

    static load(data) {
        return data ? new this(data) : null;
    }

    get isCustom() {
        return this.preset === CUSTOM_PRESET;
    }

    get keepsFormat() {
        return this.format === KEEP_FORMAT;
    }

    get changesNothing() {
        return this.isCustom && this.keepsFormat && !this.maxWidth && !this.maxHeight;
    }

    targetFormat(asset) {
        if (!this.keepsFormat) return outputFormat(this.format);
        return outputFormatOf(asset.extension) ?? outputFormat(LOSSLESS_FORMAT_ID);
    }

    qualityFor(asset) {
        if (isLosslessSource(asset.extension)) return this.losslessSourceQuality;
        return this.quality;
    }

    targetSize({ width, height }) {
        const scales = [
            limitScale(this.maxWidth, width),
            limitScale(this.maxHeight, height),
            limitScale(this.maxShortSide, shortSide({ width, height }))
        ];
        const scale = Math.min(1, ...scales);
        return {
            width: Math.max(1, Math.round(width * scale)),
            height: Math.max(1, Math.round(height * scale))
        };
    }

    needsResize(asset) {
        return (this.maxWidth && asset.width > this.maxWidth)
            || (this.maxHeight && asset.height > this.maxHeight)
            || (this.maxShortSide && shortSide(asset) > this.maxShortSide);
    }

    conforms(asset) {
        if (this.needsResize(asset)) return false;
        if (this.shrinkOnly) return !isLosslessSource(asset.extension);
        return this.targetFormat(asset).extensions.includes(asset.extension);
    }

    save() {
        if (!this.isCustom) return { preset: this.preset };
        const { maxWidth, maxHeight, format, quality } = this;
        return { maxWidth, maxHeight, format, quality };
    }
}
