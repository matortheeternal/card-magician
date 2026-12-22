import ArtAsset from '../ArtAsset.js';
import ConversionProfile from './ConversionProfile.js';
import ConvertOperation from './ConvertOperation.js';

function asset(path, width = 2000, height = 1000) {
    return new ArtAsset({ path, width, height });
}

describe('Converting art', () => {
    it('plans a format and size for images that need converting', () => {
        const profile = new ConversionProfile({ targetWidth: 1000, format: 'webp' });
        const operation = new ConvertOperation({}, profile).plan([asset('a.png')]);
        const [item] = operation.items;
        expect(item.format.id).toBe('webp');
        expect(item.size).toEqual({ width: 1000, height: 500 });
    });

    it('skips images it cannot or need not convert', () => {
        const profile = new ConversionProfile({ format: 'webp' });
        const assets = [asset('a.webp'), asset('b.gif'), asset('c.png', 0, 0)];
        const operation = new ConvertOperation({}, profile).plan(assets);
        expect(operation.items).toEqual([]);
        expect(operation.skipped.map(skip => skip.reason))
            .toEqual(['conforms', 'animated', 'notIndexed']);
    });

    it('converts only lossless and oversized images with a preset', () => {
        const profile = new ConversionProfile({ preset: 'webp-lossless' });
        const assets = [asset('a.jpg', 1200, 900), asset('b.png', 800, 600),
                        asset('c.jpg', 4000, 2000)];
        const operation = new ConvertOperation({}, profile).plan(assets);
        expect(operation.items.map(item => [item.asset.path, item.quality]))
            .toEqual([['b.png', 100], ['c.jpg', 90]]);
        expect(operation.items[1].size).toEqual({ width: 3200, height: 1600 });
        expect(operation.skipped.map(skip => skip.reason)).toEqual(['conforms']);
    });

    it('keeps originals that a preset could not make smaller', () => {
        const profile = new ConversionProfile({ preset: 'webp' });
        const operation = new ConvertOperation({}, profile);
        const png = asset('a.png', 800, 600);
        const unchanged = { asset: png, size: { width: 800, height: 600 } };
        const resized = { asset: png, size: { width: 400, height: 300 } };
        const input = new Uint8Array(10);
        expect(operation.keepsOriginal(unchanged, input, new Uint8Array(10))).toBeTrue();
        expect(operation.keepsOriginal(unchanged, input, new Uint8Array(9))).toBeFalse();
        expect(operation.keepsOriginal(resized, input, new Uint8Array(20))).toBeFalse();
    });

    it('always replaces images with custom settings', () => {
        const profile = new ConversionProfile({ format: 'webp' });
        const operation = new ConvertOperation({}, profile);
        const unchanged = { asset: asset('a.png', 8, 6), size: { width: 8, height: 6 } };
        expect(operation.keepsOriginal(unchanged, new Uint8Array(1), new Uint8Array(5)))
            .toBeFalse();
    });
});
