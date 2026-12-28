import { withRecentSearch } from './recentSearches.js';

describe('Recent art searches', () => {
    it('puts the latest search first without repeating it', () => {
        expect(withRecentSearch(['elf', 'Red Dragon'], 'red dragon'))
            .toEqual(['red dragon', 'elf']);
    });

    it('keeps the eight latest searches', () => {
        const searches = ['1', '2', '3', '4', '5', '6', '7', '8'];
        expect(withRecentSearch(searches, 'elf'))
            .toEqual(['elf', '1', '2', '3', '4', '5', '6', '7']);
    });

    it('leaves out empty searches and bare image references', () => {
        const searches = ['elf'];
        expect(withRecentSearch(searches, '')).toEqual(['elf']);
        expect(withRecentSearch(searches, 'img:abc123')).toEqual(['elf']);
        expect(withRecentSearch(searches, 'like:obLq1k')).toEqual(['elf']);
        expect(withRecentSearch(searches, 'like:obLq1k red'))
            .toEqual(['like:obLq1k red', 'elf']);
    });
});
