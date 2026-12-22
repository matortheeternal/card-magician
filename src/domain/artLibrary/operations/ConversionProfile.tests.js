import ArtAsset from '../ArtAsset.js';
import ConversionProfile, { PRESETS } from './ConversionProfile.js';

function asset(path, width, height) {
    return new ArtAsset({ path, width, height });
}

describe('Art conversion profiles', () => {
    it('shrinks images only until they still cover the target size', () => {
        const profile = new ConversionProfile({ targetWidth: 1000, targetHeight: 800 });
        expect(profile.targetSize({ width: 4000, height: 2000 }))
            .toEqual({ width: 1600, height: 800 });
        expect(profile.targetSize({ width: 2000, height: 4000 }))
            .toEqual({ width: 1000, height: 2000 });
        expect(profile.targetSize({ width: 3000, height: 600 }))
            .toEqual({ width: 3000, height: 600 });
        expect(profile.targetSize({ width: 300, height: 200 }))
            .toEqual({ width: 300, height: 200 });
    });

    it('ignores a missing target side', () => {
        const profile = new ConversionProfile({ targetWidth: 500 });
        expect(profile.targetSize({ width: 1000, height: 4000 }))
            .toEqual({ width: 500, height: 2000 });
        const unlimited = new ConversionProfile();
        expect(unlimited.needsResize(asset('a.png', 9000, 9000))).toBeFalse();
    });

    it('keeps each image format, or uses PNG when it cannot be written', () => {
        const profile = new ConversionProfile();
        expect(profile.targetFormat(asset('a.jpeg', 1, 1)).id).toBe('jpeg');
        expect(profile.targetFormat(asset('a.bmp', 1, 1)).id).toBe('png');
        expect(profile.changesNothing).toBeTrue();
    });

    it('accepts images in the target format and within the limits', () => {
        const profile = new ConversionProfile({ targetWidth: 1000, format: 'webp' });
        expect(profile.conforms(asset('a.webp', 1000, 3000))).toBeTrue();
        expect(profile.conforms(asset('a.webp', 1001, 300))).toBeFalse();
        expect(profile.conforms(asset('a.png', 800, 300))).toBeFalse();
    });

    it('round-trips through saved data', () => {
        const profile = new ConversionProfile({ targetHeight: 1200, format: 'jpeg' });
        const saved = profile.save();
        expect(ConversionProfile.load(saved).save()).toEqual(saved);
        expect(ConversionProfile.load(null)).toBeNull();
    });

    it('saves only the name of a preset', () => {
        const data = { preset: 'webp-lossless', targetWidth: 10 };
        const profile = new ConversionProfile(data);
        expect(profile.save()).toEqual({ preset: 'webp-lossless' });
        expect(profile.targetWidth).toBe(1600);
        expect(profile.changesNothing).toBeFalse();
    });

    it('shrinks the shortest side of large images to the preset limit', () => {
        const profile = new ConversionProfile({ preset: 'webp' });
        expect(profile.targetSize({ width: 3200, height: 1800 }))
            .toEqual({ width: 2844, height: 1600 });
        expect(profile.targetSize({ width: 1500, height: 4000 }))
            .toEqual({ width: 1500, height: 4000 });
        expect(profile.needsResize(asset('a.jpg', 1601, 1700))).toBeTrue();
    });

    it('leaves small compressed images alone when shrinking', () => {
        const profile = new ConversionProfile({ preset: 'webp' });
        expect(profile.conforms(asset('a.jpg', 1200, 1600))).toBeTrue();
        expect(profile.conforms(asset('a.webp', 900, 900))).toBeTrue();
        expect(profile.conforms(asset('a.png', 900, 900))).toBeFalse();
        expect(profile.conforms(asset('a.bmp', 900, 900))).toBeFalse();
        expect(profile.conforms(asset('a.jpg', 1700, 2400))).toBeFalse();
    });

    it('keeps lossless images lossless only in the lossless preset', () => {
        const lossy = new ConversionProfile({ preset: 'webp' });
        const lossless = new ConversionProfile({ preset: 'webp-lossless' });
        expect(lossy.qualityFor(asset('a.png', 1, 1))).toBe(90);
        expect(lossless.qualityFor(asset('a.png', 1, 1))).toBe(100);
        expect(lossless.qualityFor(asset('a.jpg', 1, 1))).toBe(90);
        expect(Object.keys(PRESETS)).toEqual(['webp', 'webp-lossless']);
    });
});
