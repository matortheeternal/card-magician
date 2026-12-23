import AetherIndexSource from './AetherIndexSource.js';

function sourceAnswering(response) {
    const requests = [];
    const source = new AetherIndexSource({
        endpoint: 'http://localhost:8080',
        request: async (url, options) => {
            requests.push({ url, options });
            return response;
        }
    });
    return { source, requests };
}

describe('aether-index art source', () => {
    it('searches with one layer and presents results', async () => {
        const { source, requests } = sourceAnswering({
            total: 1,
            hidden: { canon: 3 },
            results: [{
                id: 'obLq1k', title: 'Elain', artist: 'Louise Goalby',
                artistUrl: 'https://www.artstation.com/fleetingember',
                url: 'https://www.artstation.com/artwork/obLq1k',
                platform: 'artstation', imageUrl: '/image/artwork/obLq1k'
            }]
        });
        const { results, total, hidden } = await source.search({ query: 'green elf' });
        const body = { layers: ['green elf'], offset: 0, limit: 60 };
        expect(requests).toEqual([{
            url: 'http://localhost:8080/api/search',
            options: { method: 'POST', body }
        }]);
        expect(total).toBe(1);
        expect(hidden).toEqual({ canon: 3 });
        expect(results[0].platform).toBe('ArtStation');
        expect(results[0].imageUrl).toBe('http://localhost:8080/image/artwork/obLq1k');
        expect(results[0].key).toBe('aether-index:obLq1k');
    });

    it('sends the categories to hide with each search', async () => {
        const { source, requests } = sourceAnswering({ results: [] });
        await source.search({ query: 'elf', exclude: ['canon'] });
        expect(requests[0].options.body.exclude).toEqual(['canon']);
    });

    it('drops links that are not http or https', async () => {
        const { source } = sourceAnswering({
            results: [{ id: 'x', url: 'javascript:alert(1)', artistUrl: 'file:///etc' }]
        });
        const [result] = (await source.search({ query: 'x' })).results;
        expect(result.url).toBe('');
        expect(result.artistUrl).toBe('');
    });

    it('matches perceptual hashes to artworks', async () => {
        const { source, requests } = sourceAnswering({
            matches: [{
                hash: 'aa', results: [{
                    id: 'qA8GE2', title: 'Dragon Rider', artist: 'Alexandr Elichev',
                    url: 'https://www.artstation.com/artwork/qA8GE2',
                    platform: 'artstation', distance: 2
                }]
            }, { hash: 'bb', results: [] }]
        });
        const matches = await source.match(['aa', 'bb'], 7);
        expect(requests[0]).toEqual({
            url: 'http://localhost:8080/api/match',
            options: { method: 'POST', body: { hashes: ['aa', 'bb'], maxDistance: 7 } }
        });
        expect(matches[0][0].art.artist).toBe('Alexandr Elichev');
        expect(matches[0][0].distance).toBe(2);
        expect(matches[1]).toEqual([]);
    });
});
