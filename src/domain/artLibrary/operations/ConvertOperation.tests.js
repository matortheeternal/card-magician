import ArtAsset from '../ArtAsset.js';
import ConversionProfile from './ConversionProfile.js';
import ConvertOperation from './ConvertOperation.js';

function asset(path, width = 2000, height = 1000) {
    return new ArtAsset({ path, width, height });
}

describe('Converting art', () => {
    it('plans a format and size for images that need converting', () => {
        const profile = new ConversionProfile({ maxWidth: 1000, format: 'webp' });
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
});
