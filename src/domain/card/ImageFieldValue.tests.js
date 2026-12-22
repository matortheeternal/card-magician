import ImageFieldValue from './ImageFieldValue.js';

describe('ImageFieldValue source', () => {
    const source = {
        artist: 'Jane Doe', sourceUrl: 'https://example.com/elf', hash: 'abc'
    };

    it('keeps an image source through saving, loading, and cloning', async () => {
        const loaded = await ImageFieldValue.load({ width: 300, height: 200, source });
        const saved = await loaded.clone().save();
        expect(saved.source).toEqual(source);
        expect((await ImageFieldValue.load(saved)).source.artist).toBe('Jane Doe');
    });

    it('saves no source for images without one', async () => {
        const value = await ImageFieldValue.load({ width: 300, height: 200 });
        expect(value.source).toBeNull();
        expect(Object.hasOwn(await value.save(), 'source')).toBeFalse();
    });
});
