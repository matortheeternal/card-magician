import { countArtUsage, findArtUsage } from './artUsage.js';
import { perceptualHashOfBytes } from './perceptualHash.js';

function card(...hashes) {
    const fields = hashes.map((hash, index) => [`image${index}`, { source: { hash } }]);
    return { files: { fields: [...fields, ['empty', {}]] } };
}

async function stripes(colors, size = 64) {
    const canvas = new OffscreenCanvas(size * colors.length, size);
    const context = canvas.getContext('2d');
    colors.forEach((color, index) => {
        context.fillStyle = color;
        context.fillRect(index * size, 0, size, size);
    });
    const blob = await canvas.convertToBlob({ type: 'image/png' });
    return new Uint8Array(await blob.arrayBuffer());
}

let nextUrl = 0;

function cardWithImage(bytes, source = null) {
    const image = {
        imageUrl: `test-image-${nextUrl++}`,
        source,
        loadImageData: async () => bytes
    };
    return { files: { fields: [['art', image]] } };
}

describe('Art library usage', () => {
    it('counts the cards that use each library image', () => {
        const usage = countArtUsage([card('a', 'b'), card('a'), card()]);
        expect(usage.get('a')).toBe(2);
        expect(usage.get('b')).toBe(1);
        expect(usage.size).toBe(2);
    });

    it('counts a card once when it reuses an image', () => {
        expect(countArtUsage([card('a', 'a')]).get('a')).toBe(1);
    });

    it('recognizes card art that looks like a library image', async () => {
        const art = await stripes(['#000', '#fff', '#000', '#888', '#fff', '#222']);
        const other = await stripes(['#fff', '#000', '#fff', '#222', '#000', '#888']);
        const asset = { hash: 'art', perceptualHash: await perceptualHashOfBytes(art) };
        const cards = [
            cardWithImage(art),
            cardWithImage(art, { hash: 'changed-since' }),
            cardWithImage(other),
            card('art')
        ];
        const usage = await findArtUsage(cards, [asset]);
        expect([...usage]).toEqual([['art', 3]]);
    });
});
