import ArtAsset from '../ArtAsset.js';
import ConversionProfile from './ConversionProfile.js';

function asset(path, width, height) {
    return new ArtAsset({ path, width, height });
}

describe('Art conversion profiles', () => {
    it('fits images inside the limits without upscaling', () => {
        const profile = new ConversionProfile({ maxWidth: 1000, maxHeight: 800 });
        expect(profile.targetSize({ width: 2000, height: 1000 }))
            .toEqual({ width: 1000, height: 500 });
        expect(profile.targetSize({ width: 1000, height: 1600 }))
            .toEqual({ width: 500, height: 800 });
        expect(profile.targetSize({ width: 300, height: 200 }))
            .toEqual({ width: 300, height: 200 });
    });

    it('treats a missing limit as unlimited', () => {
        const profile = new ConversionProfile({ maxWidth: 500 });
        expect(profile.targetSize({ width: 1000, height: 4000 }))
            .toEqual({ width: 500, height: 2000 });
    });

    it('keeps each image format, or uses PNG when it cannot be written', () => {
        const profile = new ConversionProfile();
        expect(profile.targetFormat(asset('a.jpeg', 1, 1)).id).toBe('jpeg');
        expect(profile.targetFormat(asset('a.bmp', 1, 1)).id).toBe('png');
        expect(profile.changesNothing).toBeTrue();
    });

    it('accepts images in the target format and within the limits', () => {
        const profile = new ConversionProfile({ maxWidth: 1000, format: 'webp' });
        expect(profile.conforms(asset('a.webp', 1000, 3000))).toBeTrue();
        expect(profile.conforms(asset('a.webp', 1001, 300))).toBeFalse();
        expect(profile.conforms(asset('a.png', 800, 300))).toBeFalse();
    });

    it('round-trips through saved data', () => {
        const saved = new ConversionProfile({ maxHeight: 1200, format: 'jpeg' }).save();
        expect(ConversionProfile.load(saved).save()).toEqual(saved);
        expect(ConversionProfile.load(null)).toBeNull();
    });
});
