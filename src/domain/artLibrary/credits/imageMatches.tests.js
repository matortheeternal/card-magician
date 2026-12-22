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
            match: async hashes => {
                requests.push(hashes.length);
                return hashes.map(hash => {
                    return hash === 'center7' ? [result('art7', 'Ann', 1)] : [];
                });
            }
        };
        const matches = await findImageMatches(source, assets);
        expect(requests).toEqual([500]);
        expect([...matches]).toEqual([['a7', { key: 'art7', artist: 'Ann' }]]);
    });

    it('accepts close matches only when they stand apart', () => {
        expect(acceptedMatch([result('a', 'Ann', 1), result('b', 'Bo', 1)]).key)
            .toBe('a');
        expect(acceptedMatch([result('a', 'Ann', 2), result('b', 'Bo', 7)]).key)
            .toBe('a');
        expect(acceptedMatch([result('a', 'Ann', 2), result('b', 'Bo', 6)])).toBeNull();
        expect(acceptedMatch([result('a', 'Ann', 4), result('c', 'Ann', 4)]).key)
            .toBe('a');
        expect(acceptedMatch([result('a', 'Ann', 5)])).toBeNull();
        expect(acceptedMatch([])).toBeNull();
    });
});
