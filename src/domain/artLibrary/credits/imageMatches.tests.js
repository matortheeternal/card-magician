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
        expect(acceptedMatch([result('a', 'Ann', 3), result('b', 'Bo', 4)]).key)
            .toBe('a');
        expect(acceptedMatch([result('a', 'Ann', 6), result('b', 'Bo', 9)]).key)
            .toBe('a');
        expect(acceptedMatch([result('a', 'Ann', 6), result('b', 'Bo', 7)])).toBeNull();
        expect(acceptedMatch([result('a', 'Ann', 6), result('c', 'Ann', 6)]).key)
            .toBe('a');
        expect(acceptedMatch([result('a', 'Ann', 8)])).toBeNull();
        expect(acceptedMatch([])).toBeNull();
    });
});
