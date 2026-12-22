import {
    LOSSLESS_FORMAT_ID, isLosslessSource, outputFormat, outputFormatOf
} from './imageFormats.js';

export const KEEP_FORMAT = 'keep';
export const DEFAULT_QUALITY = 90;
export const LOSSLESS_QUALITY = 100;
export const CUSTOM_PRESET = 'custom';
export const DEFAULT_PRESET = 'webp';

export const PRESET_TARGET = 1600;

const SHRINK = { targetWidth: PRESET_TARGET, targetHeight: PRESET_TARGET, format: 'webp',
    quality: DEFAULT_QUALITY, shrinkOnly: true };

export const PRESETS = {
    webp: { ...SHRINK, losslessSourceQuality: DEFAULT_QUALITY },
    'webp-lossless': { ...SHRINK, losslessSourceQuality: LOSSLESS_QUALITY }
};

function targetScale(target, length) {
    return target ? target / length : 0;
}

function customSettings({ targetWidth = 0, targetHeight = 0, format = KEEP_FORMAT,
    quality = DEFAULT_QUALITY }) {
    return { targetWidth, targetHeight, format, quality, shrinkOnly: false };
}

function resolveSettings({ preset = CUSTOM_PRESET, ...custom }) {
    if (!PRESETS[preset]) return { preset: CUSTOM_PRESET, ...customSettings(custom) };
    return { ...PRESETS[preset], preset };
}

export default class ConversionProfile {
    constructor(data = {}) {
        const settings = resolveSettings(data);
        this.preset = settings.preset;
        this.targetWidth = settings.targetWidth;
        this.targetHeight = settings.targetHeight;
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
        const resizes = this.targetWidth || this.targetHeight;
        return this.isCustom && this.keepsFormat && !resizes;
    }

    targetFormat(asset) {
        if (!this.keepsFormat) return outputFormat(this.format);
        return outputFormatOf(asset.extension) ?? outputFormat(LOSSLESS_FORMAT_ID);
    }

    qualityFor(asset) {
        if (isLosslessSource(asset.extension)) return this.losslessSourceQuality;
        return this.quality;
    }

    scaleFor({ width, height }) {
        if (!this.targetWidth && !this.targetHeight) return 1;
        const widthScale = targetScale(this.targetWidth, width);
        const heightScale = targetScale(this.targetHeight, height);
        return Math.min(1, Math.max(widthScale, heightScale));
    }

    targetSize({ width, height }) {
        const scale = this.scaleFor({ width, height });
        return {
            width: Math.max(1, Math.round(width * scale)),
            height: Math.max(1, Math.round(height * scale))
        };
    }

    needsResize(asset) {
        return this.scaleFor(asset) < 1;
    }

    conforms(asset) {
        if (this.needsResize(asset)) return false;
        if (this.shrinkOnly) return !isLosslessSource(asset.extension);
        return this.targetFormat(asset).extensions.includes(asset.extension);
    }

    save() {
        if (!this.isCustom) return { preset: this.preset };
        const { targetWidth, targetHeight, format, quality } = this;
        return { targetWidth, targetHeight, format, quality };
    }
}
