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
    it('searches with stacked layers and presents results', async () => {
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
        const criteria = {
            layers: ['s:gpt', 'green elf'], offset: 0, limit: 60, artistCap: 3,
            exclude: ['canon']
        };
        const { items, total, hidden } = await source.search(criteria);
        const body = { mode: 'artworks', ...criteria };
        expect(requests).toEqual([{
            url: 'http://localhost:8080/api/search',
            options: { method: 'POST', body }
        }]);
        expect(total).toBe(1);
        expect(hidden).toEqual({ canon: 3 });
        expect(items[0].platform).toBe('ArtStation');
        expect(items[0].imageUrl).toBe('http://localhost:8080/image/artwork/obLq1k');
        expect(items[0].key).toBe('aether-index:obLq1k');
    });

    it('presents artists with samples of their work', async () => {
        const { source } = sourceAnswering({
            artists: [{
                artist: 'Louise Goalby', matches: 12, samples: [{
                    id: 'obLq1k', artistUrl: 'https://www.artstation.com/fleetingember'
                }]
            }]
        });
        const { items } = await source.search({ mode: 'artists', layers: ['elf'] });
        expect(items[0].name).toBe('Louise Goalby');
        expect(items[0].matches).toBe(12);
        expect(items[0].url).toBe('https://www.artstation.com/fleetingember');
        expect(items[0].samples[0].key).toBe('aether-index:obLq1k');
    });

    it('explains how each layer was understood', async () => {
        const { source } = sourceAnswering({
            layers: [{
                query: '-s:gpt', terms: [{
                    kind: 'set', negate: true, query: '-s:gpt', label: 'Guildpact',
                    count: 160, images: ['/image/scryfall/a']
                }]
            }]
        });
        const { layers } = await source.search({ layers: ['-s:gpt'] });
        expect(layers).toEqual([{
            query: '-s:gpt', terms: [{
                kind: 'set', isNegated: true, query: '-s:gpt', label: 'Guildpact',
                count: 160, images: ['http://localhost:8080/image/scryfall/a']
            }]
        }]);
    });

    it('names the card a canon artwork is printed on', async () => {
        const card = { title: 'Llanowar Elves', setName: 'Dominaria' };
        const { source } = sourceAnswering({
            results: [
                { id: 'a', canon: { card } },
                { id: 'b', canon: { card: null } },
                { id: 'c', canon: null }
            ]
        });
        const { items } = await source.search({ layers: ['elf'] });
        expect(items.map(({ canon }) => canon)).toEqual([
            { cardName: 'Llanowar Elves', setName: 'Dominaria' },
            { cardName: '', setName: '' },
            null
        ]);
    });

    it('uploads an image file unchanged', async () => {
        const { source, requests } = sourceAnswering({ id: 'u1' });
        const file = new File(['pixels'], 'art.png', { type: 'image/png' });
        expect(await source.uploadImage(file)).toBe('u1');
        const { url, options } = requests[0];
        expect(url).toBe('http://localhost:8080/api/uploads');
        expect(options.contentType).toBe('image/png');
        expect(new TextDecoder().decode(options.body)).toBe('pixels');
    });

    it('drops links that are not http or https', async () => {
        const { source } = sourceAnswering({
            results: [{ id: 'x', url: 'javascript:alert(1)', artistUrl: 'file:///etc' }]
        });
        const [result] = (await source.search({ layers: ['x'] })).items;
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
