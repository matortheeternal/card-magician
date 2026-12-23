import { acceptedMatch, findImageMatches } from './imageMatches.js';

function result(key, artist, distance) {
    return { art: { key, artist }, distance };
}

describe('Image matches', () => {
    it('asks about both fingerprints of each image in batches', async () => {
        const assets = Array.from({ length: 251 }, (_, index) => ({
            id: `a${index}`,
            perceptualHash: index ? `full${index}` : null,
            centerHash: index ? `center${index}` : null
        }));
        const requests = [];
        const source = {
            match: async (hashes, maxDistance) => {
                requests.push({ count: hashes.length, maxDistance });
                return hashes.map(hash => {
                    return hash === 'center7' ? [result('art7', 'Ann', 1)] : [];
                });
            }
        };
        const matches = await findImageMatches(source, assets);
        expect(requests).toEqual([{ count: 500, maxDistance: 7 }]);
        expect([...matches]).toEqual([['a7', { key: 'art7', artist: 'Ann' }]]);
    });

    it('accepts close matches only when they stand apart', () => {
        expect(acceptedMatch([result('a', 'Ann', 1), result('b', 'Bo', 1)]).key)
            .toBe('a');
        expect(acceptedMatch([result('a', 'Ann', 2), result('b', 'Bo', 7)]).key)
            .toBe('a');
        expect(acceptedMatch([result('a', 'Ann', 2), result('b', 'Bo', 6)])).toBeNull();
        expect(acceptedMatch([result('a', 'Ann', 3), result('c', 'Ann', 3)]).key)
            .toBe('a');
        expect(acceptedMatch([result('a', 'Ann', 4)])).toBeNull();
        expect(acceptedMatch([])).toBeNull();
    });
});
