import { countArtUsage } from './artUsage.js';

function card(...hashes) {
    const fields = hashes.map((hash, index) => [`image${index}`, { source: { hash } }]);
    return { files: { fields: [...fields, ['empty', {}]] } };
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
});
