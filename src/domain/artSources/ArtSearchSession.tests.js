import ArtSearchSession from './ArtSearchSession.js';

const PAGE_SIZE = 60;

function pageOf(count, name = 'art') {
    return {
        items: Array.from({ length: count }, (_, index) => `${name} ${index}`),
        layers: [], total: 100, hidden: { canon: 3 }, tookMs: 12
    };
}

function sessionAnswering(answer) {
    const requests = [];
    const source = {
        search: async criteria => {
            requests.push(criteria);
            return answer(criteria);
        }
    };
    const session = new ArtSearchSession({
        getSource: async () => source, getExclude: () => ['canon']
    });
    return { session, requests };
}

describe('Art search session', () => {
    it('searches within the searches stacked under it', async () => {
        const { session, requests } = sessionAnswering(() => pageOf(1));
        await session.stack('s:gpt');
        await session.search(' green elf ');
        expect(requests.at(-1)).toEqual({
            layers: ['s:gpt', 'green elf'], offset: 0, limit: PAGE_SIZE,
            mode: 'artworks', artistCap: 3, exclude: ['canon']
        });
    });

    it('drops stacked searches when starting over', async () => {
        const { session, requests } = sessionAnswering(() => pageOf(1));
        await session.stack('s:gpt');
        await session.startOver('green elf');
        expect(requests.at(-1).layers).toEqual(['green elf']);
    });

    it('swaps the current search with the layer being edited', async () => {
        const { session } = sessionAnswering(() => pageOf(1));
        await session.stack('s:gpt');
        await session.search('elf');
        await session.editLayer(0);
        expect(session.draft).toBe('s:gpt');
        expect(session.layers).toEqual(['elf']);
    });

    it('appends pages until a short page arrives', async () => {
        const { session } = sessionAnswering(({ offset }) => pageOf(offset ? 5 : 60));
        await session.search('elf');
        expect(session.hasMore).toBeTrue();
        await session.loadMore();
        expect(session.items.length).toBe(65);
        expect(session.hasMore).toBeFalse();
    });

    it('ignores an answer that a newer search overtook', async () => {
        const pending = [];
        const { session } = sessionAnswering(() => new Promise(resolve => {
            pending.push(resolve);
        }));
        const searches = [session.search('elf'), session.search('orc')];
        await Promise.resolve();
        await Promise.resolve();
        pending[1](pageOf(1, 'orc'));
        pending[0](pageOf(1, 'elf'));
        await Promise.all(searches);
        expect(session.items).toEqual(['orc 0']);
    });

    it('keeps loaded results when the next page fails', async () => {
        const { session } = sessionAnswering(({ offset }) => {
            if (offset) throw new Error('offline');
            return pageOf(60);
        });
        await session.search('elf');
        await session.loadMore();
        expect(session.items.length).toBe(60);
        expect(session.error.message).toBe('offline');
        expect(session.isLoading).toBeFalse();
    });

    it('clears results when the search is cleared', async () => {
        const { session } = sessionAnswering(() => pageOf(3));
        await session.search('elf');
        await session.search('');
        expect(session.items).toEqual([]);
        expect(session.hasAnswer).toBeFalse();
    });
});
